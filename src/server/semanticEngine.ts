import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {env, pipeline} from '@huggingface/transformers';
import {enrichQueryForEmbedding} from '../lib/hinglishNormalizer';
import {buildLocalGeetaGuidance, CURATED_THEMES} from '../lib/localGeetaMatcher';
import type {AskGitaMatchedVerse, GitaDataset, GitaVerse} from '../types/gita';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '../..');

const MODEL_ID = 'Xenova/paraphrase-multilingual-MiniLM-L12-v2';
const MAX_SEMANTIC_CACHE = 3000;
const SEMANTIC_CACHE_TTL_MS = 60 * 24 * 60 * 60 * 1000; // 60 days

export interface AskGuidancePayload {
  problemTitleEn: string;
  problemTitleHi: string;
  innerConflictConcept: string;
  destructuredPointsEn: string[];
  destructuredPointsHi: string[];
  matchedVerses: AskGitaMatchedVerse[];
  guidanceEn: string;
  guidanceHi: string;
  contemplationEn: string;
  contemplationHi: string;
}

interface IndexedVerse {
  id: string;
  chapter: number;
  verse: number;
  vec: Float32Array;
}

interface IndexedTheme {
  id: string;
  vectors: Float32Array[];
}

interface SemanticCacheRecord {
  key: string;
  question: string;
  vecBase64: string;
  vec: Float32Array;
  data: AskGuidancePayload;
  expiresAt: number;
}

interface SerializedSemanticCache {
  version: number;
  entries: Array<{
    key: string;
    question: string;
    vecBase64: string;
    data: AskGuidancePayload;
    expiresAt: number;
  }>;
}

interface RawSemanticIndexFile {
  version: number;
  model: string;
  dim: number;
  verses: Array<{id: string; chapter: number; verse: number; v: string}>;
  themes: Array<{id: string; vectors: string[]}>;
}

type FeatureExtractor = (
  text: string,
  options?: {pooling?: 'mean' | 'cls' | 'none'; normalize?: boolean},
) => Promise<{data: Float32Array | number[]}>;

function decodeBase64ToUnitVector(b64: string): Float32Array {
  const buf = Buffer.from(b64, 'base64');
  const int8 = new Int8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  const out = new Float32Array(int8.length);
  let normSq = 0;
  for (let i = 0; i < int8.length; i += 1) {
    const val = int8[i] / 127;
    out[i] = val;
    normSq += val * val;
  }
  const invNorm = normSq > 0 ? 1 / Math.sqrt(normSq) : 1;
  for (let i = 0; i < out.length; i += 1) {
    out[i] *= invNorm;
  }
  return out;
}

function quantizeUnitVectorToBase64(vec: Float32Array): string {
  const bytes = new Int8Array(vec.length);
  for (let i = 0; i < vec.length; i += 1) {
    const scaled = Math.round(vec[i] * 127);
    bytes[i] = Math.max(-127, Math.min(127, scaled));
  }
  return Buffer.from(bytes.buffer).toString('base64');
}

function dotProduct(a: Float32Array, b: Float32Array): number {
  const len = Math.min(a.length, b.length);
  let sum = 0;
  for (let i = 0; i < len; i += 1) {
    sum += a[i] * b[i];
  }
  return sum;
}

function normalizeQuestionKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/[?!.,।|"'`~()[\]{}]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function resolveWritableDir(preferred: string, fallbackName: string): string {
  try {
    fs.mkdirSync(preferred, {recursive: true});
    const probe = path.join(preferred, `.probe-${process.pid}`);
    fs.writeFileSync(probe, 'ok');
    fs.unlinkSync(probe);
    return preferred;
  } catch {
    const fallback = path.join(os.tmpdir(), fallbackName);
    try {
      fs.mkdirSync(fallback, {recursive: true});
    } catch {
      // Ignore if tmpdir is restricted
    }
    return fallback;
  }
}

// ---------------------------------------------------------------------------
// Singleton State (701 Shloks + 25 Themes + Persistent Semantic Cache + ONNX)
// ---------------------------------------------------------------------------

const versesById = new Map<string, GitaVerse>();
const indexedVerses: IndexedVerse[] = [];
const indexedThemes: IndexedTheme[] = [];
const themesById = new Map(CURATED_THEMES.map(t => [t.id, t]));
const semanticCache = new Map<string, SemanticCacheRecord>();

let staticDataLoaded = false;
let extractorInstance: FeatureExtractor | null = null;
let extractorPromise: Promise<FeatureExtractor | null> | null = null;
let persistTimer: NodeJS.Timeout | null = null;
let cacheFilePath = path.join(ROOT, 'data/semantic-cache.json');

function loadStaticCorpusAndIndex() {
  if (staticDataLoaded) return;
  staticDataLoaded = true;

  // 1. Load authentic 701-shlok dataset
  const gitaCandidates = [
    path.join(ROOT, 'public/data/gita.json'),
    path.join(ROOT, 'dist/data/gita.json'),
  ];
  for (const candidate of gitaCandidates) {
    if (fs.existsSync(candidate)) {
      try {
        const dataset = JSON.parse(fs.readFileSync(candidate, 'utf-8')) as GitaDataset;
        for (const verse of dataset.verses) {
          versesById.set(verse.id, verse);
        }
        break;
      } catch (err) {
        console.warn('Semantic engine: could not load gita.json:', err);
      }
    }
  }

  // 2. Load pre-computed 701-shlok & 25-theme semantic vector index (~445 KB)
  const indexPath = path.join(ROOT, 'data/gita-semantic-index.json');
  if (fs.existsSync(indexPath)) {
    try {
      const raw = JSON.parse(fs.readFileSync(indexPath, 'utf-8')) as RawSemanticIndexFile;
      for (const item of raw.verses) {
        indexedVerses.push({
          id: item.id,
          chapter: item.chapter,
          verse: item.verse,
          vec: decodeBase64ToUnitVector(item.v),
        });
      }
      for (const theme of raw.themes) {
        indexedThemes.push({
          id: theme.id,
          vectors: theme.vectors.map(decodeBase64ToUnitVector),
        });
      }
      console.log(
        `Semantic index loaded: ${indexedVerses.length} shloks, ${indexedThemes.length} themes.`,
      );
    } catch (err) {
      console.warn('Semantic engine: could not load gita-semantic-index.json:', err);
    }
  }

  // 3. Load persisted semantic AI answer cache if present
  const cacheDir = resolveWritableDir(path.join(ROOT, 'data'), 'geeta-darshan-cache');
  cacheFilePath = path.join(cacheDir, 'semantic-cache.json');
  if (fs.existsSync(cacheFilePath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(cacheFilePath, 'utf-8')) as SerializedSemanticCache;
      const now = Date.now();
      let restored = 0;
      for (const entry of parsed.entries || []) {
        if (!entry?.key || !entry?.vecBase64 || !entry?.data) continue;
        if (entry.expiresAt <= now) continue;
        semanticCache.set(entry.key, {
          key: entry.key,
          question: entry.question,
          vecBase64: entry.vecBase64,
          vec: decodeBase64ToUnitVector(entry.vecBase64),
          data: entry.data,
          expiresAt: entry.expiresAt,
        });
        restored += 1;
      }
      if (restored > 0) {
        console.log(`Semantic cache restored: ${restored} saved reflections.`);
      }
    } catch {
      // Ignore corrupt cache file and start clean
    }
  }
}

function scheduleCachePersist() {
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    try {
      const now = Date.now();
      const entries: SerializedSemanticCache['entries'] = [];
      for (const rec of semanticCache.values()) {
        if (rec.expiresAt > now) {
          entries.push({
            key: rec.key,
            question: rec.question,
            vecBase64: rec.vecBase64,
            data: rec.data,
            expiresAt: rec.expiresAt,
          });
        }
      }
      const payload: SerializedSemanticCache = {version: 1, entries};
      const tmpPath = `${cacheFilePath}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(payload));
      fs.renameSync(tmpPath, cacheFilePath);
    } catch {
      // Silently stay in-memory if running on a read-only filesystem
    }
  }, 1500);
}

async function getExtractor(): Promise<FeatureExtractor | null> {
  if (extractorInstance) return extractorInstance;
  if (!extractorPromise) {
    extractorPromise = (async () => {
      try {
        env.cacheDir = resolveWritableDir(
          path.join(ROOT, '.cache/transformers'),
          'geeta-transformers-cache',
        );
        const t0 = performance.now();
        const pipe = (await pipeline('feature-extraction', MODEL_ID, {
          dtype: 'q8',
        })) as unknown as FeatureExtractor;
        extractorInstance = pipe;
        console.log(
          `Multilingual semantic model ready (${MODEL_ID}) in ${Math.round(performance.now() - t0)} ms.`,
        );
        return pipe;
      } catch (err) {
        console.warn('Semantic model failed to initialize (falling back gracefully):', err);
        extractorPromise = null;
        return null;
      }
    })();
  }
  return extractorPromise;
}

/**
 * Non-blocking startup initializer so Express binds port 3000 immediately
 * while the quantized ONNX embedding model warms up in the background.
 */
export function warmupSemanticEngine() {
  loadStaticCorpusAndIndex();
  void getExtractor();
}

export function isValidCanonicalVerse(chapter: number, verse: number): boolean {
  loadStaticCorpusAndIndex();
  if (versesById.size === 0) {
    return chapter >= 1 && chapter <= 18 && verse >= 1 && verse <= 78;
  }
  return versesById.has(`${chapter}.${verse}`);
}

/**
 * Embeds a user question (English, Hindi Devanagari, or Hinglish) into a 384-dim unit vector
 * locally on CPU using zero external API calls (~20-35ms once warmed).
 */
export async function embedQuestion(
  rawQuestion: string,
  timeoutMs = 6000,
): Promise<Float32Array | null> {
  loadStaticCorpusAndIndex();
  const enriched = enrichQueryForEmbedding(rawQuestion);
  if (!enriched) return null;

  let timer: NodeJS.Timeout | null = null;
  try {
    const extractor = await Promise.race([
      getExtractor(),
      new Promise<null>(resolve => {
        timer = setTimeout(() => resolve(null), timeoutMs);
      }),
    ]);
    if (!extractor) return null;
    const output = await extractor(enriched, {pooling: 'mean', normalize: true});
    return output.data instanceof Float32Array
      ? output.data
      : Float32Array.from(output.data);
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Layer 1: Check whether a previously answered Gemini reflection already covers
 * this question's exact text OR underlying semantic meaning (0 AI API calls).
 */
export function findSemanticCacheHit(
  question: string,
  queryVec: Float32Array | null,
  minSimilarity = 0.74,
): {data: AskGuidancePayload; matchType: 'exact-cache' | 'semantic-cache'; similarity: number} | null {
  loadStaticCorpusAndIndex();
  const now = Date.now();
  const key = normalizeQuestionKey(question);

  // 1. Exact normalized match
  const exact = semanticCache.get(key);
  if (exact) {
    if (exact.expiresAt <= now) {
      semanticCache.delete(key);
    } else {
      // Refresh LRU position
      semanticCache.delete(key);
      semanticCache.set(key, exact);
      return {data: exact.data, matchType: 'exact-cache', similarity: 1};
    }
  }

  // 2. Semantic meaning similarity match across all saved Gemini reflections
  if (!queryVec || semanticCache.size === 0) return null;

  let bestRecord: SemanticCacheRecord | null = null;
  let bestScore = -1;

  for (const [entryKey, rec] of semanticCache.entries()) {
    if (rec.expiresAt <= now) {
      semanticCache.delete(entryKey);
      continue;
    }
    const sim = dotProduct(queryVec, rec.vec);
    if (sim > bestScore) {
      bestScore = sim;
      bestRecord = rec;
    }
  }

  if (bestRecord && bestScore >= minSimilarity) {
    // Refresh LRU position
    semanticCache.delete(bestRecord.key);
    semanticCache.set(bestRecord.key, bestRecord);
    return {
      data: bestRecord.data,
      matchType: 'semantic-cache',
      similarity: Number(bestScore.toFixed(3)),
    };
  }

  return null;
}

/**
 * Stores a fresh Gemini reflection alongside its compact Int8 meaning vector
 * so future users asking similar dilemmas receive it instantly with 0 API calls.
 */
export function saveSemanticCacheEntry(
  question: string,
  queryVec: Float32Array | null,
  data: AskGuidancePayload,
) {
  loadStaticCorpusAndIndex();
  const key = normalizeQuestionKey(question);
  if (!key) return;

  const vec = queryVec ?? new Float32Array(384);
  const vecBase64 = quantizeUnitVectorToBase64(vec);

  if (semanticCache.has(key)) {
    semanticCache.delete(key);
  }
  semanticCache.set(key, {
    key,
    question: question.trim(),
    vecBase64,
    vec,
    data,
    expiresAt: Date.now() + SEMANTIC_CACHE_TTL_MS,
  });

  while (semanticCache.size > MAX_SEMANTIC_CACHE) {
    const oldestKey = semanticCache.keys().next().value;
    if (!oldestKey) break;
    semanticCache.delete(oldestKey);
  }

  scheduleCachePersist();
}

/**
 * Layer 2 (RAG Grounding): Retrieves the top-K semantically closest canonical shloks
 * from all 701 verses so Gemini / Gemma 4 is grounded in authentic Geeta text.
 */
export function retrieveTopSemanticShloks(
  queryVec: Float32Array | null,
  topK = 5,
): Array<{verse: GitaVerse; score: number}> {
  loadStaticCorpusAndIndex();
  if (!queryVec || indexedVerses.length === 0) return [];

  const scored: Array<{id: string; score: number}> = [];
  for (const item of indexedVerses) {
    scored.push({id: item.id, score: dotProduct(queryVec, item.vec)});
  }
  scored.sort((a, b) => b.score - a.score);

  const results: Array<{verse: GitaVerse; score: number}> = [];
  for (const candidate of scored) {
    const verseObj = versesById.get(candidate.id);
    if (verseObj) {
      results.push({verse: verseObj, score: candidate.score});
      if (results.length >= topK) break;
    }
  }
  return results;
}

/**
 * Layer 3 (Unlimited Meaning-Based Guidance):
 * 100% zero external API calls, unlimited throughput.
 * 1) Reuses a rich saved Gemini answer if semantic similarity >= 0.80.
 * 2) Otherwise matches meaning across 25 multi-prototype life themes + all 701 shloks.
 * 3) Falls back cleanly to deterministic local matching if ONNX is still booting.
 */
export async function buildSemanticGuidance(question: string): Promise<{
  payload: AskGuidancePayload;
  matchType: 'exact-cache' | 'semantic-cache' | 'semantic-index' | 'lexical-fallback';
  similarity?: number;
}> {
  loadStaticCorpusAndIndex();
  const trimmed = question.trim();
  const queryVec = await embedQuestion(trimmed, 8000);

  // Step 1: Reuse high-confidence Gemini reflection from Semantic Cache if available
  const cacheHit = findSemanticCacheHit(trimmed, queryVec, 0.72);
  if (cacheHit) {
    return {
      payload: cacheHit.data,
      matchType: cacheHit.matchType,
      similarity: cacheHit.similarity,
    };
  }

  // Fallback if ONNX embedding is temporarily unavailable
  if (!queryVec || indexedThemes.length === 0) {
    const fallback = buildLocalGeetaGuidance(trimmed, versesById);
    return {
      payload: {
        problemTitleEn: fallback.problemTitleEn,
        problemTitleHi: fallback.problemTitleHi,
        innerConflictConcept: fallback.innerConflictConcept,
        destructuredPointsEn: fallback.destructuredPointsEn,
        destructuredPointsHi: fallback.destructuredPointsHi,
        matchedVerses: fallback.matchedVerses,
        guidanceEn: fallback.guidanceEn,
        guidanceHi: fallback.guidanceHi,
        contemplationEn: fallback.contemplationEn,
        contemplationHi: fallback.contemplationHi,
      },
      matchType: 'lexical-fallback',
    };
  }

  // Step 2: Score all 25 curated life themes via multi-prototype cosine similarity
  let bestThemeId = CURATED_THEMES[0].id;
  let bestThemeScore = -1;

  for (const indexed of indexedThemes) {
    let top1 = -1;
    let top2 = -1;
    for (const protoVec of indexed.vectors) {
      const sim = dotProduct(queryVec, protoVec);
      if (sim > top1) {
        top2 = top1;
        top1 = sim;
      } else if (sim > top2) {
        top2 = sim;
      }
    }
    // Emphasize strongest prototype while rewarding consistent secondary agreement
    const combined = top2 > 0 ? top1 * 0.82 + top2 * 0.18 : top1;
    if (combined > bestThemeScore) {
      bestThemeScore = combined;
      bestThemeId = indexed.id;
    }
  }

  // Step 3: Retrieve top semantically matched shloks across all 701 authentic verses
  const topShloks = retrieveTopSemanticShloks(queryVec, 5);
  const bestTheme = themesById.get(bestThemeId) || CURATED_THEMES[0];

  // If the question is highly niche/philosophical (weak theme alignment, strong direct verse match),
  // surface the top 3 semantically matched shloks directly from the 701-shlok archive
  if (bestThemeScore < 0.36 && topShloks.length >= 2) {
    const directVerses: AskGitaMatchedVerse[] = topShloks.slice(0, 3).map(({verse}) => ({
      chapter: verse.chapter,
      verse: verse.verse,
      relevanceEn: `Semantically matched by meaning from Chapter ${verse.chapter} of the Bhagavad Geeta for your question.`,
      relevanceHi: `आपके प्रश्न के भाव और अर्थ के आधार पर भगवद्गीता के अध्याय ${verse.chapter} से चयनित श्लोक।`,
    }));
    return {
      payload: {
        problemTitleEn: 'Shloks Matched to the Meaning of Your Question',
        problemTitleHi: 'आपके प्रश्न के भाव से जुड़े भगवद्गीता के श्लोक',
        innerConflictConcept: 'Viveka & Swadhyaya — Meaning-Guided Reflection',
        destructuredPointsEn: [
          'Your question touches a distinct reflection that goes beyond standard everyday dilemmas.',
          'The verses below were selected by meaning across all 700 shloks of the Shrimad Bhagavad Geeta.',
          'Read each shlok unhurriedly and notice which teaching brings quiet clarity to your situation.',
        ],
        destructuredPointsHi: [
          'आपका प्रश्न एक विशिष्ट चिंतन को स्पर्श करता है जो सामान्य दैनिक विषयों से आगे जाता है।',
          'नीचे दिए गए श्लोक संपूर्ण ७०० श्लोकों के अर्थ और भाव के आधार पर चुने गए हैं।',
          'प्रत्येक श्लोक को शांति से पढ़ें और देखें कि कौन-सा संदेश आपकी परिस्थिति को सबसे स्पष्ट दिशा देता है।',
        ],
        matchedVerses: directVerses,
        guidanceEn:
          'Spend a few calm minutes reading these verses and listening to their Sanskrit recitation. Notice the core quality they invite—clarity, steadiness, compassion, or selfless duty—and bring one quiet step of that wisdom into your day.',
        guidanceHi:
          'इन श्लोकों को कुछ शांत क्षणों तक पढ़ें या इनका सस्वर पाठ सुनें। देखें कि ये किस गुण—स्पष्टता, स्थिरता, करुणा या निष्काम कर्तव्य—की ओर प्रेरित कर रहे हैं, और आज उसी का एक छोटा-सा अभ्यास करें।',
        contemplationEn: 'Which insight from these shloks speaks most directly to what I am facing today?',
        contemplationHi: 'इन श्लोकों का कौन-सा संदेश आज मेरी परिस्थिति से सबसे सीधे जुड़ता है?',
      },
      matchType: 'semantic-index',
      similarity: Number((topShloks[0]?.score || 0).toFixed(3)),
    };
  }

  // Combine the best meaning-matched theme's canonical verses + the strongest fresh 701-shlok semantic match
  const verifiedThemeVerses = bestTheme.verses.filter(v =>
    isValidCanonicalVerse(v.chapter, v.verse),
  );
  const usedIds = new Set(verifiedThemeVerses.map(v => `${v.chapter}.${v.verse}`));
  const finalVerses = [...verifiedThemeVerses];

  const distinctShlok = topShloks.find(item => !usedIds.has(item.verse.id));
  if (distinctShlok && distinctShlok.score >= 0.44) {
    const bonusVerse: AskGitaMatchedVerse = {
      chapter: distinctShlok.verse.chapter,
      verse: distinctShlok.verse.verse,
      relevanceEn: `Selected by semantic meaning across all 700 shloks (Chapter ${distinctShlok.verse.chapter}) for the specific nuance of your question.`,
      relevanceHi: `आपके प्रश्न के विशेष भाव के आधार पर संपूर्ण ७०० श्लोकों के संग्रह (अध्याय ${distinctShlok.verse.chapter}) से चयनित।`,
    };
    if (finalVerses.length >= 3) {
      finalVerses[2] = bonusVerse;
    } else {
      finalVerses.push(bonusVerse);
    }
  }

  return {
    payload: {
      problemTitleEn: bestTheme.problemTitleEn,
      problemTitleHi: bestTheme.problemTitleHi,
      innerConflictConcept: bestTheme.innerConflictConcept,
      destructuredPointsEn: bestTheme.destructuredPointsEn,
      destructuredPointsHi: bestTheme.destructuredPointsHi,
      matchedVerses: finalVerses.slice(0, 3),
      guidanceEn: bestTheme.guidanceEn,
      guidanceHi: bestTheme.guidanceHi,
      contemplationEn: bestTheme.contemplationEn,
      contemplationHi: bestTheme.contemplationHi,
    },
    matchType: 'semantic-index',
    similarity: Number(bestThemeScore.toFixed(3)),
  };
}
