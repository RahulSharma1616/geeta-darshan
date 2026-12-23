import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {GoogleGenAI} from '@google/genai';
import {
  buildSemanticGuidance,
  embedQuestion,
  findSemanticCacheHit,
  isValidCanonicalVerse,
  retrieveTopSemanticShloks,
  saveSemanticCacheEntry,
  warmupSemanticEngine,
  type AskGuidancePayload,
} from './src/server/semanticEngine';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
// Trust single reverse proxy hop (Cloud Run) so req.ip reflects the visitor's real IP
app.set('trust proxy', 1);

// Lightweight security headers (preserve iframe embedding for preview compatibility)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'microphone=(self)');
  next();
});

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Shared server-side Gemini client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// ---------------------------------------------------------------------------
// Zero-cost In-Memory Rate Limiters, Answer Cache & Audio Cache
// ---------------------------------------------------------------------------

const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

interface RateWindow {
  timestamps: number[];
}

function createSlidingWindowLimiter(maxRequests: number, windowMs: number, maxTrackedKeys = 5000) {
  const buckets = new Map<string, RateWindow>();

  const prune = (now: number) => {
    if (buckets.size <= maxTrackedKeys) return;
    for (const [key, entry] of buckets.entries()) {
      const fresh = entry.timestamps.filter(ts => now - ts < windowMs);
      if (fresh.length === 0) {
        buckets.delete(key);
      } else {
        entry.timestamps = fresh;
      }
      if (buckets.size <= maxTrackedKeys * 0.8) break;
    }
  };

  return {
    check(key: string): {allowed: boolean; retryAfterSec: number} {
      const now = Date.now();
      const entry = buckets.get(key);
      if (!entry) return {allowed: true, retryAfterSec: 0};
      const fresh = entry.timestamps.filter(ts => now - ts < windowMs);
      entry.timestamps = fresh;
      if (fresh.length >= maxRequests) {
        const oldest = fresh[0];
        const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
        return {allowed: false, retryAfterSec};
      }
      return {allowed: true, retryAfterSec: 0};
    },
    consume(key: string): {allowed: boolean; retryAfterSec: number} {
      const now = Date.now();
      prune(now);
      const status = this.check(key);
      if (!status.allowed) return status;
      const entry = buckets.get(key);
      if (entry) {
        entry.timestamps.push(now);
      } else {
        buckets.set(key, {timestamps: [now]});
      }
      return {allowed: true, retryAfterSec: 0};
    },
  };
}

// Silent zero-cost fair-use guardrails for fresh AI calls (similar questions & fallback remain unlimited)
const askDeviceHourLimiter = createSlidingWindowLimiter(3, HOUR_MS);
const askDeviceDayLimiter = createSlidingWindowLimiter(15, DAY_MS);
// Shared Wi-Fi / household IP ceilings (allows ~4 readers on one network at 3/hr each)
const askIpHourLimiter = createSlidingWindowLimiter(12, HOUR_MS);
const askIpDayLimiter = createSlidingWindowLimiter(50, DAY_MS);
// Anti-bot flood burst cap per IP
const askBurstLimiter = createSlidingWindowLimiter(15, MINUTE_MS);
// Project-wide hard daily ceiling across all free-tier models combined
const askProjectDayLimiter = createSlidingWindowLimiter(12000, DAY_MS);

// Strictly free-tier model allowlist (never includes paid-only models; zero billing guarantee)
type AskModelMode = 'interactions' | 'gemma-structured' | 'gemma-compact';

interface AskModelSlot {
  id: string;
  mode: AskModelMode;
  thinkingLevel?: 'low';
  minuteLimiter: ReturnType<typeof createSlidingWindowLimiter>;
  dayLimiter: ReturnType<typeof createSlidingWindowLimiter>;
  cooldownUntil: number;
  inFlight: number;
  maxConcurrentBeforeSpill: number;
}

const ASK_MODEL_POOL: AskModelSlot[] = [
  {
    // Primary: Gemini Flash (free tier) — best Hindi/Sanskrit & Geeta nuance
    id: 'gemini-helium',
    mode: 'interactions',
    thinkingLevel: 'low',
    minuteLimiter: createSlidingWindowLimiter(15, MINUTE_MS),
    dayLimiter: createSlidingWindowLimiter(250, DAY_MS),
    cooldownUntil: 0,
    inFlight: 0,
    maxConcurrentBeforeSpill: 4,
  },
  {
    // Tier 2: Gemini Flash Lite (free tier) — fast, separate free quota bucket
    id: 'gemini-3.5-flash-lite',
    mode: 'interactions',
    minuteLimiter: createSlidingWindowLimiter(15, MINUTE_MS),
    dayLimiter: createSlidingWindowLimiter(300, DAY_MS),
    cooldownUntil: 0,
    inFlight: 0,
    maxConcurrentBeforeSpill: 6,
  },
  {
    // Tier 3: Gemma 4 31B open-weights (free tier, native instructions & JSON)
    id: 'gemma-4-31b-it',
    mode: 'gemma-structured',
    minuteLimiter: createSlidingWindowLimiter(15, MINUTE_MS),
    dayLimiter: createSlidingWindowLimiter(1200, DAY_MS),
    cooldownUntil: 0,
    inFlight: 0,
    maxConcurrentBeforeSpill: 6,
  },
  {
    // Tier 4: Gemma 4 26B MoE open-weights (free tier, fast separate quota)
    id: 'gemma-4-26b-a4b-it',
    mode: 'gemma-structured',
    minuteLimiter: createSlidingWindowLimiter(15, MINUTE_MS),
    dayLimiter: createSlidingWindowLimiter(1200, DAY_MS),
    cooldownUntil: 0,
    inFlight: 0,
    maxConcurrentBeforeSpill: 6,
  },
];

// Audio proxy anti-scraping guardrails (generous for normal chapter listening, blocks bots/egress abuse)
const audioIpLimiter = createSlidingWindowLimiter(90, 10 * MINUTE_MS);
const audioGlobalUpstreamLimiter = createSlidingWindowLimiter(60, MINUTE_MS);

// In-app Suggestions & Appreciation Box rate limits (no user sign-in required, blocks spam bots)
const feedbackDeviceHourLimiter = createSlidingWindowLimiter(3, HOUR_MS);
const feedbackDeviceDayLimiter = createSlidingWindowLimiter(6, DAY_MS);
const feedbackIpHourLimiter = createSlidingWindowLimiter(10, HOUR_MS);
const feedbackIpDayLimiter = createSlidingWindowLimiter(25, DAY_MS);
const feedbackGlobalDayLimiter = createSlidingWindowLimiter(300, DAY_MS);

const FORMSUBMIT_TARGET =
  process.env.FORMSUBMIT_TARGET?.trim() || 'd7caa9ccebe48e788a8043ca10282aaf';

function getClientIp(req: express.Request): string {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  return ip.trim();
}

function getDeviceKey(req: express.Request): string {
  const ip = getClientIp(req);
  const rawId = req.get('x-geeta-client-id')?.trim() || '';
  const safeId = /^[a-zA-Z0-9_-]{8,64}$/.test(rawId) ? rawId : 'anon';
  return `${ip}:${safeId}`;
}

// Answer LRU Cache (up to 2,000 normalized questions, 30-day TTL)
interface CachedAskAnswer {
  data: Record<string, unknown>;
  expiresAt: number;
}
const MAX_ASK_CACHE_ENTRIES = 2000;
const ASK_CACHE_TTL_MS = 30 * DAY_MS;
const askAnswerCache = new Map<string, CachedAskAnswer>();
const askInFlight = new Map<string, Promise<Record<string, unknown>>>();

function normalizeQuestionKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/[?!.,।|"'`~()[\]{}]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getCachedAskAnswer(key: string): Record<string, unknown> | null {
  const entry = askAnswerCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    askAnswerCache.delete(key);
    return null;
  }
  // Refresh LRU order
  askAnswerCache.delete(key);
  askAnswerCache.set(key, entry);
  return entry.data;
}

function setCachedAskAnswer(key: string, data: Record<string, unknown>) {
  if (askAnswerCache.has(key)) {
    askAnswerCache.delete(key);
  }
  askAnswerCache.set(key, {data, expiresAt: Date.now() + ASK_CACHE_TTL_MS});
  if (askAnswerCache.size > MAX_ASK_CACHE_ENTRIES) {
    const oldestKey = askAnswerCache.keys().next().value;
    if (oldestKey) askAnswerCache.delete(oldestKey);
  }
}

// Audio LRU Cache (up to 60 popular MP3 recitations, max 20 MB total) + in-flight dedup
interface CachedAudio {
  buffer: Buffer;
  contentType: string;
}
const MAX_AUDIO_CACHE_ENTRIES = 60;
const MAX_AUDIO_CACHE_BYTES = 20 * 1024 * 1024;
const MAX_SINGLE_AUDIO_BYTES = 2 * 1024 * 1024;
const audioCache = new Map<string, CachedAudio>();
let audioCacheTotalBytes = 0;
const audioInFlight = new Map<string, Promise<CachedAudio>>();

function getCachedAudio(url: string): CachedAudio | null {
  const entry = audioCache.get(url);
  if (!entry) return null;
  audioCache.delete(url);
  audioCache.set(url, entry);
  return entry;
}

function setCachedAudio(url: string, item: CachedAudio) {
  if (item.buffer.length > MAX_SINGLE_AUDIO_BYTES) return;
  const existing = audioCache.get(url);
  if (existing) {
    audioCacheTotalBytes -= existing.buffer.length;
    audioCache.delete(url);
  }
  audioCache.set(url, item);
  audioCacheTotalBytes += item.buffer.length;

  while (
    audioCache.size > MAX_AUDIO_CACHE_ENTRIES ||
    audioCacheTotalBytes > MAX_AUDIO_CACHE_BYTES
  ) {
    const oldestKey = audioCache.keys().next().value;
    if (!oldestKey) break;
    const oldest = audioCache.get(oldestKey);
    if (oldest) audioCacheTotalBytes -= oldest.buffer.length;
    audioCache.delete(oldestKey);
  }
}

// Helper for enforcing timeouts on async promises
function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: NodeJS.Timeout | null = null;
  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error(label)), ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

// Strict SSRF-safe URL validation for human Sanskrit chanting MP3s
const ALLOWED_AUDIO_HOST = 'www.holy-bhagavad-gita.org';
const ALLOWED_AUDIO_PATH_PREFIX = '/media/audios/';

function parseAllowedAudioUrl(raw: string): string | null {
  if (!raw || raw.length > 256) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.hostname !== ALLOWED_AUDIO_HOST) return null;
    if (parsed.username || parsed.password || parsed.port) return null;
    if (!parsed.pathname.startsWith(ALLOWED_AUDIO_PATH_PREFIX)) return null;
    if (parsed.pathname.includes('..')) return null;
    if (!/^\/media\/audios\/[A-Za-z0-9_.\-]+\.mp3$/.test(parsed.pathname)) return null;
    return `https://${ALLOWED_AUDIO_HOST}${parsed.pathname}`;
  } catch {
    return null;
  }
}

// Route-specific JSON body parser (tight limit per endpoint)
const smallJsonParser = express.json({limit: '16kb'});

// ---------------------------------------------------------------------------
// API Routes
// ---------------------------------------------------------------------------

// Proxy authentic human Sanskrit chanting MP3s with server-side LRU cache & immutable headers
app.get('/api/audio', async (req, res) => {
  const clientIp = getClientIp(req);
  const ipAudioCheck = audioIpLimiter.consume(clientIp);
  if (!ipAudioCheck.allowed) {
    res.setHeader('Retry-After', String(ipAudioCheck.retryAfterSec));
    return res.status(429).json({
      error: 'Too many recitation requests from this device. Please pause a moment and try again.',
    });
  }

  const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
  const target = parseAllowedAudioUrl(rawUrl);
  if (!target) {
    return res.status(400).json({error: 'Invalid recitation audio source.'});
  }

  const sendAudio = (item: CachedAudio) => {
    res.setHeader('Content-Type', item.contentType);
    res.setHeader('Content-Length', String(item.buffer.length));
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('Accept-Ranges', 'bytes');
    return res.send(item.buffer);
  };

  const cached = getCachedAudio(target);
  if (cached) {
    return sendAudio(cached);
  }

  const globalUpstreamCheck = audioGlobalUpstreamLimiter.consume('global');
  if (!globalUpstreamCheck.allowed) {
    res.setHeader('Retry-After', String(globalUpstreamCheck.retryAfterSec));
    return res.status(503).json({
      error: 'Many readers are streaming recitations right now. Please try again in a moment.',
    });
  }

  try {
    let fetchPromise = audioInFlight.get(target);
    if (!fetchPromise) {
      fetchPromise = (async () => {
        const controller = new AbortController();
        const abortTimer = setTimeout(() => controller.abort(), 12000);
        try {
          const upstream = await fetch(target, {
            signal: controller.signal,
            headers: {
              'User-Agent': 'GeetaDarshanPWA/1.0',
            },
          });
          if (!upstream.ok) {
            const err = new Error(`Upstream audio returned ${upstream.status}`) as Error & {
              status?: number;
            };
            err.status = upstream.status;
            throw err;
          }
          const contentType = upstream.headers.get('content-type') || 'audio/mpeg';
          const buffer = Buffer.from(await upstream.arrayBuffer());
          if (buffer.length > MAX_SINGLE_AUDIO_BYTES) {
            throw new Error('Audio file exceeds safety size limit.');
          }
          const item: CachedAudio = {buffer, contentType};
          setCachedAudio(target, item);
          return item;
        } finally {
          clearTimeout(abortTimer);
        }
      })().finally(() => {
        audioInFlight.delete(target);
      });
      audioInFlight.set(target, fetchPromise);
    }

    const item = await fetchPromise;
    return sendAudio(item);
  } catch (error: unknown) {
    console.error('Audio proxy error:', error);
    const status = (error as {status?: number})?.status;
    if (status === 404) {
      return res.status(404).json({error: 'Recitation recording unavailable.'});
    }
    return res.status(502).json({error: 'Could not reach the recitation archive right now.'});
  }
});

function extractJsonObject(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
    // Strip optional markdown code fences or prose around JSON object
    const cleaned = trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
    try {
      return JSON.parse(cleaned) as Record<string, unknown>;
    } catch {
      const start = cleaned.indexOf('{');
      const end = cleaned.lastIndexOf('}');
      if (start !== -1 && end > start) {
        return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
      }
      throw new Error('Model returned non-JSON guidance output.');
    }
  }
}

function validateAskPayload(parsed: Record<string, unknown>): AskGuidancePayload {
  const hasTitle =
    (typeof parsed.problemTitleEn === 'string' && parsed.problemTitleEn.trim().length > 0) ||
    (typeof parsed.problemTitleHi === 'string' && parsed.problemTitleHi.trim().length > 0);
  const hasGuidance =
    (typeof parsed.guidanceEn === 'string' && parsed.guidanceEn.trim().length > 0) ||
    (typeof parsed.guidanceHi === 'string' && parsed.guidanceHi.trim().length > 0);

  const rawVerses = Array.isArray(parsed.matchedVerses) ? parsed.matchedVerses : [];
  const validVerses = rawVerses
    .filter((v): v is Record<string, unknown> => Boolean(v && typeof v === 'object'))
    .map(v => ({
      chapter: Number(v.chapter),
      verse: Number(v.verse),
      relevanceEn: typeof v.relevanceEn === 'string' ? v.relevanceEn.trim() : '',
      relevanceHi: typeof v.relevanceHi === 'string' ? v.relevanceHi.trim() : '',
    }))
    .filter(
      v =>
        Number.isInteger(v.chapter) &&
        Number.isInteger(v.verse) &&
        isValidCanonicalVerse(v.chapter, v.verse),
    )
    .slice(0, 3);

  if (!hasTitle || !hasGuidance || validVerses.length === 0) {
    throw new Error('Incomplete guidance JSON from model.');
  }

  return {
    problemTitleEn:
      typeof parsed.problemTitleEn === 'string' ? parsed.problemTitleEn.trim() : 'Guidance from the Bhagavad Geeta',
    problemTitleHi:
      typeof parsed.problemTitleHi === 'string' ? parsed.problemTitleHi.trim() : 'भगवद्गीता से मार्गदर्शन',
    innerConflictConcept:
      typeof parsed.innerConflictConcept === 'string' && parsed.innerConflictConcept.trim()
        ? parsed.innerConflictConcept.trim()
        : 'Dharma & Equanimity',
    destructuredPointsEn: Array.isArray(parsed.destructuredPointsEn)
      ? parsed.destructuredPointsEn.filter((p): p is string => typeof p === 'string').slice(0, 3)
      : [],
    destructuredPointsHi: Array.isArray(parsed.destructuredPointsHi)
      ? parsed.destructuredPointsHi.filter((p): p is string => typeof p === 'string').slice(0, 3)
      : [],
    matchedVerses: validVerses,
    guidanceEn: typeof parsed.guidanceEn === 'string' ? parsed.guidanceEn.trim() : '',
    guidanceHi: typeof parsed.guidanceHi === 'string' ? parsed.guidanceHi.trim() : '',
    contemplationEn: typeof parsed.contemplationEn === 'string' ? parsed.contemplationEn.trim() : '',
    contemplationHi: typeof parsed.contemplationHi === 'string' ? parsed.contemplationHi.trim() : '',
  };
}

function selectOrderedModelsForRequest(): {models: AskModelSlot[]; shortestRetrySec: number} {
  const now = Date.now();
  const ready: AskModelSlot[] = [];
  const busySpill: AskModelSlot[] = [];
  let shortestRetrySec = 60;

  for (const slot of ASK_MODEL_POOL) {
    if (slot.cooldownUntil > now) {
      shortestRetrySec = Math.min(
        shortestRetrySec,
        Math.max(1, Math.ceil((slot.cooldownUntil - now) / 1000)),
      );
      continue;
    }
    const minCheck = slot.minuteLimiter.check('global');
    const dayCheck = slot.dayLimiter.check('global');
    if (!minCheck.allowed) {
      shortestRetrySec = Math.min(shortestRetrySec, minCheck.retryAfterSec);
      continue;
    }
    if (!dayCheck.allowed) {
      shortestRetrySec = Math.min(shortestRetrySec, dayCheck.retryAfterSec);
      continue;
    }

    // Spill concurrent load to the next healthy free model so simultaneous users don't queue
    if (slot.inFlight >= slot.maxConcurrentBeforeSpill) {
      busySpill.push(slot);
    } else {
      ready.push(slot);
    }
  }

  return {
    models: [...ready, ...busySpill],
    shortestRetrySec,
  };
}

function classifyUpstreamError(error: unknown): {
  isQuotaOrRate: boolean;
  isTransient: boolean;
  isUnavailableModel: boolean;
  cooldownMs: number;
} {
  const msg = (error instanceof Error ? error.message : String(error)).toLowerCase();
  const status = (error as {status?: number})?.status;

  // Auto-skip models not enabled on this API key / project for 6 hours so no time is wasted retrying
  const isUnavailableModel =
    status === 404 ||
    status === 403 ||
    msg.includes('not_found') ||
    msg.includes('not found') ||
    msg.includes('is not enabled') ||
    msg.includes('not supported for');

  const isQuotaOrRate =
    status === 429 ||
    msg.includes('429') ||
    msg.includes('quota') ||
    msg.includes('resource_exhausted') ||
    msg.includes('rate limit');

  const isTimeout = msg.includes('timed out');

  const isTransient =
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    msg.includes('503') ||
    msg.includes('unavailable') ||
    msg.includes('overloaded') ||
    isTimeout;

  if (isUnavailableModel) {
    return {
      isQuotaOrRate: false,
      isTransient: false,
      isUnavailableModel: true,
      cooldownMs: 6 * HOUR_MS,
    };
  }
  if (isQuotaOrRate) {
    const isDaily = msg.includes('per day') || msg.includes('daily') || msg.includes('rpd');
    return {
      isQuotaOrRate: true,
      isTransient: true,
      isUnavailableModel: false,
      cooldownMs: isDaily ? 15 * MINUTE_MS : 65_000,
    };
  }
  if (isTimeout) {
    // Do not poison a healthy model for all users because one long response was slow
    return {
      isQuotaOrRate: false,
      isTransient: true,
      isUnavailableModel: false,
      cooldownMs: 0,
    };
  }
  if (isTransient) {
    return {
      isQuotaOrRate: false,
      isTransient: true,
      isUnavailableModel: false,
      cooldownMs: 15_000,
    };
  }
  return {
    isQuotaOrRate: false,
    isTransient: false,
    isUnavailableModel: false,
    cooldownMs: 5_000,
  };
}

// Structured Geeta Reflection with zero-cost 6-model free-tier adaptive failover
app.post('/api/ask-gita', smallJsonParser, async (req, res) => {
  const clientIp = getClientIp(req);
  const deviceKey = getDeviceKey(req);

  const burstCheck = askBurstLimiter.consume(clientIp);
  if (!burstCheck.allowed) {
    res.setHeader('Retry-After', String(burstCheck.retryAfterSec));
    return res.status(429).json({
      code: 'RATE_LIMITED',
      retryAfterSec: burstCheck.retryAfterSec,
      error: 'Please pause a few seconds before asking again.',
    });
  }

  const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
  const language =
    req.body?.language === 'hi' || req.body?.language === 'en' ? req.body.language : 'both';

  if (!question || question.length < 4) {
    return res.status(400).json({error: 'Please share a few words about what is on your mind.'});
  }
  if (question.length > 600) {
    return res.status(400).json({error: 'Please keep your question within 600 characters.'});
  }

  // Helper: Layer 3 automatic meaning-matched fallback across all 701 shloks (0 external AI calls)
  const sendSemanticFallback = async () => {
    const semanticResult = await buildSemanticGuidance(question);
    return res.json({...semanticResult.payload, cached: false});
  };

  // Silent honeypot protection: bots auto-filling hidden fields never consume Gemini quota
  const honeypot = typeof req.body?.website === 'string' ? req.body.website.trim() : '';
  if (honeypot.length > 0) {
    return await sendSemanticFallback();
  }

  // 1a. Check exact 30-day answer cache first (0ms, 0 API quota, does not count against fresh limit)
  const cacheKey = normalizeQuestionKey(question);
  const cachedAnswer = getCachedAskAnswer(cacheKey);
  if (cachedAnswer) {
    return res.json({...cachedAnswer, cached: true});
  }

  // 1b. Layer 1 Semantic Meaning Cache (local multilingual ONNX embedding, 0 API calls):
  // If a previously answered Gemini reflection covers the same underlying dilemma (even in
  // different wording or English/Hindi/Hinglish), return it immediately without consuming quota.
  const queryVec = await embedQuestion(question, 2500);
  const semanticHit = findSemanticCacheHit(question, queryVec, 0.74);
  if (semanticHit) {
    return res.json({...semanticHit.data, cached: true});
  }

  // 2. If an identical question is already in flight from another visitor, share that response immediately
  const sharedPending = askInFlight.get(cacheKey);
  if (sharedPending) {
    try {
      const sharedResult = await sharedPending;
      return res.json({...sharedResult, cached: true});
    } catch {
      // Fall through cleanly if the earlier in-flight call failed
    }
  }

  // 3. Silent fresh-AI fair-use guardrails: if exceeded, seamlessly serve Layer 3 meaning guidance
  const canUseFreshAi =
    Boolean(process.env.GEMINI_API_KEY) &&
    askDeviceHourLimiter.check(deviceKey).allowed &&
    askIpHourLimiter.check(clientIp).allowed &&
    askDeviceDayLimiter.check(deviceKey).allowed &&
    askIpDayLimiter.check(clientIp).allowed &&
    askProjectDayLimiter.check('global').allowed;

  if (!canUseFreshAi) {
    return await sendSemanticFallback();
  }

  // 4. Pick healthy free-tier models in adaptive failover order (fallback silently if pool is busy)
  const {models: candidateModels} = selectOrderedModelsForRequest();
  if (candidateModels.length === 0) {
    return await sendSemanticFallback();
  }

  const systemInstruction = `You are a deeply knowledgeable, calm, non-dogmatic scholar of the Shrimad Bhagavad Geeta.
When a person shares a real-life problem, emotional struggle, ethical dilemma, or life question (in English, Hindi, or Hinglish), you must:
1. Gently reflect on their situation through the psychological and philosophical lens of the Bhagavad Geeta (identifying the root inner theme such as attachment to outcomes, fear of loss, ego/pride, anger, confusion of duty, restlessness of mind, or grief).
2. Select 2 to 3 EXACT, authentic, canonical Bhagavad Geeta verses (chapter 1-18, accurate verse number within that chapter) that directly illuminate and comfort this specific situation. Never invent chapter/verse numbers.
3. Provide clear, compassionate, practical guidance grounded in those verses in BOTH natural English and clear, respectful Hindi (Devanagari). Keep each field crisp and concise (3-4 sentences max for guidance, 1-2 sentences for verse relevance).
4. Offer a brief reflective contemplation prompt in both English and Hindi.
Keep every field warm, concise, grounded, and non-technical. Always spell "Geeta" with "ee" in English.`;

  const responseSchema = {
    type: 'object',
    properties: {
      problemTitleEn: {
        type: 'string',
        description: 'Short 4-8 word calm editorial title of the situation in English',
      },
      problemTitleHi: {
        type: 'string',
        description: 'Short editorial title in Hindi (Devanagari)',
      },
      innerConflictConcept: {
        type: 'string',
        description:
          'Sanskrit/Gita philosophical concept at the root (e.g. Phala-Asakti — Attachment to Outcomes)',
      },
      destructuredPointsEn: {
        type: 'array',
        items: {type: 'string'},
        description:
          '3 concise, polite statements illuminating the situation through Gita principles in English',
      },
      destructuredPointsHi: {
        type: 'array',
        items: {type: 'string'},
        description:
          '3 concise, polite statements illuminating the situation through Gita principles in Hindi (Devanagari)',
      },
      matchedVerses: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            chapter: {type: 'integer', description: 'Bhagavad Gita chapter number (1-18)'},
            verse: {type: 'integer', description: 'Exact verse number in that chapter'},
            relevanceEn: {
              type: 'string',
              description:
                '1-2 gentle sentences explaining how this shlok speaks to the situation in English',
            },
            relevanceHi: {
              type: 'string',
              description:
                '1-2 gentle sentences explaining how this shlok speaks to the situation in Hindi (Devanagari)',
            },
          },
          required: ['chapter', 'verse', 'relevanceEn', 'relevanceHi'],
        },
      },
      guidanceEn: {
        type: 'string',
        description:
          'Practical, calm 3-4 sentence guidance applying the shloks to the user situation in English',
      },
      guidanceHi: {
        type: 'string',
        description:
          'Practical, calm 3-4 sentence guidance applying the shloks to the user situation in Hindi (Devanagari)',
      },
      contemplationEn: {
        type: 'string',
        description: 'One quiet reflective question for journaling in English',
      },
      contemplationHi: {
        type: 'string',
        description: 'One quiet reflective question for journaling in Hindi (Devanagari)',
      },
    },
    required: [
      'problemTitleEn',
      'problemTitleHi',
      'innerConflictConcept',
      'destructuredPointsEn',
      'destructuredPointsHi',
      'matchedVerses',
      'guidanceEn',
      'guidanceHi',
      'contemplationEn',
      'contemplationHi',
    ],
  };

  // Compact JSON instruction used for Gemma open-weights overflow (minimizes tokens for 15K TPM cap)
  const gemmaJsonSpec = `Return ONLY valid raw JSON (no markdown, no extra text) with exact keys:
{"problemTitleEn":"4-8 word calm title","problemTitleHi":"Hindi Devanagari title","innerConflictConcept":"Sanskrit term — English meaning","destructuredPointsEn":["p1","p2","p3"],"destructuredPointsHi":["p1","p2","p3"],"matchedVerses":[{"chapter":2,"verse":47,"relevanceEn":"1-2 sentences","relevanceHi":"1-2 Hindi sentences"}],"guidanceEn":"3 concise compassionate sentences (spell Geeta with ee)","guidanceHi":"3 concise Hindi Devanagari sentences","contemplationEn":"1 short question","contemplationHi":"1 short Hindi question"}
Select 2-3 authentic canonical Bhagavad Geeta verses (chapter 1-18).`;

  // Layer 2 RAG Grounding: retrieve top semantically matched canonical shloks from all 701 verses
  const ragCandidates = retrieveTopSemanticShloks(queryVec, 5);
  const ragContext =
    ragCandidates.length > 0
      ? `\n\nSemantically related canonical shloks from the 700-verse archive (prefer these when deeply fitting, or select even better authentic Bhagavad Geeta verses):\n${ragCandidates
          .map(
            item =>
              `- BG ${item.verse.chapter}.${item.verse.verse}: ${item.verse.english.replace(/\s+/g, ' ').trim().slice(0, 180)}`,
          )
          .join('\n')}`
      : '';

  const callFreeModelSlot = async (slot: AskModelSlot): Promise<string> => {
    if (slot.mode === 'interactions') {
      const interaction = await withTimeout(
        ai.interactions.create({
          model: slot.id,
          system_instruction: systemInstruction,
          ...(slot.thinkingLevel
            ? {generation_config: {thinking_level: slot.thinkingLevel}}
            : {}),
          input: `User's question or life dilemma (preferred display mode: ${language}):\n"${question}"${ragContext}`,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: responseSchema,
          },
        }),
        24000,
        `Model ${slot.id} timed out.`,
      );
      return interaction.output_text?.trim() || '';
    }

    if (slot.mode === 'gemma-structured') {
      const response = await withTimeout(
        ai.models.generateContent({
          model: slot.id,
          contents: `${gemmaJsonSpec}${ragContext}\n\nUser question (${language}): "${question}"`,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
          },
        }),
        18000,
        `Model ${slot.id} timed out.`,
      );
      return response.text?.trim() || '';
    }

    // gemma-compact: inline instructions, no systemInstruction/responseMimeType
    const compactPrompt = `Calm Bhagavad Geeta scholar. Spell "Geeta" with "ee" in English. Answer warmly in English & Hindi Devanagari.\n${gemmaJsonSpec}${ragContext}\nQuestion (${language}): "${question}"`;
    const response = await withTimeout(
      ai.models.generateContent({
        model: slot.id,
        contents: compactPrompt,
      }),
      18000,
      `Model ${slot.id} timed out.`,
    );
    return response.text?.trim() || '';
  };

  try {
    const pending = (async () => {
      let lastError: unknown = null;

      for (const slot of candidateModels) {
        if (slot.cooldownUntil > Date.now()) continue;
        slot.inFlight += 1;
        slot.minuteLimiter.consume('global');
        slot.dayLimiter.consume('global');

        try {
          const raw = await callFreeModelSlot(slot);
          if (!raw) {
            throw new Error(`Empty guidance response from ${slot.id}.`);
          }
          const validated = validateAskPayload(extractJsonObject(raw));
          slot.cooldownUntil = 0;
          askProjectDayLimiter.consume('global');
          setCachedAskAnswer(cacheKey, validated as unknown as Record<string, unknown>);
          saveSemanticCacheEntry(question, queryVec, validated);
          return validated as unknown as Record<string, unknown>;
        } catch (err) {
          lastError = err;
          const info = classifyUpstreamError(err);
          if (info.cooldownMs > 0) {
            slot.cooldownUntil = Date.now() + info.cooldownMs;
          }
          console.warn(
            `Ask Geeta failover: ${slot.id} failed (${err instanceof Error ? err.message : 'error'}), cooling down ${Math.round(info.cooldownMs / 1000)}s`,
          );
        } finally {
          slot.inFlight = Math.max(0, slot.inFlight - 1);
        }
      }

      throw lastError || new Error('All free guidance models are currently busy.');
    })().finally(() => {
      askInFlight.delete(cacheKey);
    });

    askInFlight.set(cacheKey, pending);

    const parsed = await pending;
    // Only consume user's fresh AI allowance after a successful AI answer
    askDeviceHourLimiter.consume(deviceKey);
    askDeviceDayLimiter.consume(deviceKey);
    askIpHourLimiter.consume(clientIp);
    askIpDayLimiter.consume(clientIp);

    return res.json({...parsed, cached: false});
  } catch (error: unknown) {
    console.error('Ask Gita API failover -> serving semantic guidance:', error);
    try {
      return await sendSemanticFallback();
    } catch {
      return res.status(500).json({
        code: 'ASK_FAILED',
        error: 'Unable to fetch guidance right now. Please try again shortly.',
      });
    }
  }
});

const ALLOWED_FEEDBACK_CATEGORIES: ReadonlySet<string> = new Set([
  'appreciation',
  'suggestion',
  'bug',
]);

// In-App Suggestions, Rating & Appreciation Box (zero sign-in required; delivers straight to creator's email via FormSubmit)
app.post('/api/feedback', smallJsonParser, (req, res) => {
  const clientIp = getClientIp(req);
  const deviceKey = getDeviceKey(req);

  // Silent honeypot drop for automated form bots
  const honeypot = typeof req.body?.website === 'string' ? req.body.website.trim() : '';
  if (honeypot.length > 0) {
    return res.json({ok: true});
  }

  const deviceHour = feedbackDeviceHourLimiter.check(deviceKey);
  const ipHour = feedbackIpHourLimiter.check(clientIp);
  const deviceDay = feedbackDeviceDayLimiter.check(deviceKey);
  const ipDay = feedbackIpDayLimiter.check(clientIp);
  const globalDay = feedbackGlobalDayLimiter.check('global');

  if (
    !deviceHour.allowed ||
    !ipHour.allowed ||
    !deviceDay.allowed ||
    !ipDay.allowed ||
    !globalDay.allowed
  ) {
    const retryAfterSec = !deviceHour.allowed
      ? deviceHour.retryAfterSec
      : !ipHour.allowed
        ? ipHour.retryAfterSec
        : !deviceDay.allowed
          ? deviceDay.retryAfterSec
          : !ipDay.allowed
            ? ipDay.retryAfterSec
            : globalDay.retryAfterSec;
    res.setHeader('Retry-After', String(retryAfterSec));
    return res.status(429).json({
      code: 'FEEDBACK_RATE_LIMITED',
      retryAfterSec,
      error: 'Thank you for sharing! Please wait a little while before sending another note.',
    });
  }

  const rating = Number(req.body?.rating);
  const category =
    typeof req.body?.category === 'string' && ALLOWED_FEEDBACK_CATEGORIES.has(req.body.category)
      ? req.body.category
      : 'suggestion';
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  const senderName =
    typeof req.body?.senderName === 'string' ? req.body.senderName.trim().slice(0, 80) : '';
  const locale = req.body?.locale === 'hi' ? 'hi' : 'en';

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({error: 'Please choose a star rating from 1 to 5.'});
  }
  if (message.length < 6) {
    return res.status(400).json({error: 'Please write at least a few words before sending.'});
  }
  if (message.length > 1200) {
    return res.status(400).json({error: 'Please keep your feedback within 1,200 characters.'});
  }

  const ratingText = `${rating} / 5 Stars`;
  const categoryLabel =
    category === 'appreciation'
      ? 'Appreciation'
      : category === 'bug'
        ? 'Issue / Typo'
        : 'Suggestion';
  const subject = `Geeta Darshan [${categoryLabel}] ${rating}/5 Stars`;

  // Server-validated FormSubmit handoff: browser posts FormData directly from the visitor's IP
  // (avoids Cloud Run shared-IP rate limits & ensures FormSubmit parses every field cleanly)
  feedbackDeviceHourLimiter.consume(deviceKey);
  feedbackDeviceDayLimiter.consume(deviceKey);
  feedbackIpHourLimiter.consume(clientIp);
  feedbackIpDayLimiter.consume(clientIp);
  feedbackGlobalDayLimiter.consume('global');

  return res.json({
    ok: true,
    delivery: 'formsubmit',
    endpoint: `https://formsubmit.co/ajax/${FORMSUBMIT_TARGET}`,
    fields: {
      _subject: subject,
      _captcha: 'false',
      _honey: '',
      name: senderName || 'Anonymous Reader',
      rating: ratingText,
      category: categoryLabel,
      message,
      language: locale === 'hi' ? 'Hindi' : 'English',
    },
  });
});

// Handle oversized JSON payloads gracefully
app.use(
  (
    err: {status?: number; type?: string},
    _req: express.Request,
    res: express.Response,
    next: express.NextFunction,
  ) => {
    if (err?.type === 'entity.too.large' || err?.status === 413) {
      return res.status(413).json({
        error: 'Your message is a bit too long. Please keep it concise and try again.',
      });
    }
    return next(err);
  },
);

// ---------------------------------------------------------------------------
// SEO Helpers: Safe Public Origin, robots.txt, sitemap.xml & Absolute OG Tags
// ---------------------------------------------------------------------------

function getPublicOrigin(req: express.Request): string {
  const rawHost = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
  if (
    rawHost &&
    /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(rawHost) &&
    !/^(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$/i.test(rawHost) &&
    !/(^|\.)ai\.studio$/i.test(rawHost.split(':')[0])
  ) {
    const rawProto = (req.get('x-forwarded-proto') || req.protocol || 'https').split(',')[0].trim();
    const proto = rawProto === 'http' ? 'http' : 'https';
    return `${proto}://${rawHost}`;
  }
  const configured = process.env.APP_URL?.trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // Ignore malformed APP_URL
    }
  }
  return `http://localhost:${PORT}`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function injectAbsoluteSeoUrls(html: string, origin: string): string {
  const safeOrigin = origin.replace(/\/+$/, '');
  return html
    .replace('<!-- __CANONICAL_TAG__ -->', `<link rel="canonical" href="${safeOrigin}/" />`)
    .replace(
      /<meta\s+property="og:url"\s+content="\/"\s*\/?>/i,
      `<meta property="og:url" content="${safeOrigin}/" />`,
    )
    .replace(
      /<meta\s+property="og:image"\s+content="\/og-image\.jpg"\s*\/?>/i,
      `<meta property="og:image" content="${safeOrigin}/og-image.jpg" />`,
    )
    .replace(
      /<meta\s+name="twitter:image"\s+content="\/og-image\.jpg"\s*\/?>/i,
      `<meta name="twitter:image" content="${safeOrigin}/og-image.jpg" />`,
    )
    .replace('"url": "/"', `"url": "${safeOrigin}/"`)
    .replace('"image": "/og-image.jpg"', `"image": "${safeOrigin}/og-image.jpg"`);
}

app.get('/robots.txt', (req, res) => {
  const origin = getPublicOrigin(req);
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(`User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${origin}/sitemap.xml\n`);
});

app.get('/sitemap.xml', (req, res) => {
  const origin = getPublicOrigin(req);
  const urls = [
    {loc: `${origin}/`, priority: '1.0', changefreq: 'daily'},
    {loc: `${origin}/?tab=chapters`, priority: '0.9', changefreq: 'weekly'},
    {loc: `${origin}/?tab=ask`, priority: '0.8', changefreq: 'weekly'},
    {loc: `${origin}/?tab=explore`, priority: '0.8', changefreq: 'weekly'},
  ];
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(
      u =>
        `  <url>\n    <loc>${escapeXml(u.loc)}</loc>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`,
    ),
    '</urlset>',
  ].join('\n');
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(xml);
});

async function startServer() {
  if (!isProd) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const indexHtmlPath = path.join(distPath, 'index.html');
    const indexHtmlTemplate = fs.existsSync(indexHtmlPath)
      ? fs.readFileSync(indexHtmlPath, 'utf-8')
      : null;

    app.use(
      express.static(distPath, {
        index: false,
        setHeaders: (res, filePath) => {
          const base = path.basename(filePath);
          if (
            base === 'index.html' ||
            base === 'sw.js' ||
            base === 'sw-notifications.js' ||
            base === 'registerSW.js' ||
            base === 'manifest.webmanifest' ||
            base.startsWith('workbox-')
          ) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      }),
    );
    app.get('*', (req, res) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      if (indexHtmlTemplate) {
        const origin = getPublicOrigin(req);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        return res.send(injectAbsoluteSeoUrls(indexHtmlTemplate, origin));
      }
      return res.sendFile(indexHtmlPath);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Geeta Darshan server running on http://0.0.0.0:${PORT}`);
    warmupSemanticEngine();
  });
}

startServer();
