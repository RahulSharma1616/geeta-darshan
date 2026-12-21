import 'dotenv/config';
import express from 'express';
import path from 'path';
import {fileURLToPath} from 'url';
import {GoogleGenAI} from '@google/genai';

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

// Per-device (IP + anonymous client ID) limits prevent individual spam
const askDeviceHourLimiter = createSlidingWindowLimiter(1, HOUR_MS);
const askDeviceDayLimiter = createSlidingWindowLimiter(6, DAY_MS);
// Per-IP ceilings allow a household/shared Wi-Fi to share without blocking one another while capping IP abuse
const askIpHourLimiter = createSlidingWindowLimiter(4, HOUR_MS);
const askIpDayLimiter = createSlidingWindowLimiter(15, DAY_MS);
// Lightweight anti-spam cap even for cached question lookups
const askBurstLimiter = createSlidingWindowLimiter(15, MINUTE_MS);
// Global safety circuit breakers (per-minute + hard daily free-tier budget)
const ASK_GLOBAL_MINUTE_CAP = Math.min(
  30,
  Math.max(1, Number(process.env.ASK_GEETA_MINUTE_CAP) || 15),
);
const ASK_GLOBAL_DAILY_CAP = Math.min(
  500,
  Math.max(0, Number(process.env.ASK_GEETA_DAILY_CAP) || 250),
);
const askGlobalMinuteLimiter = createSlidingWindowLimiter(ASK_GLOBAL_MINUTE_CAP, MINUTE_MS);
const askGlobalDayLimiter = createSlidingWindowLimiter(ASK_GLOBAL_DAILY_CAP, DAY_MS);

// Audio proxy anti-scraping guardrails (generous for normal chapter listening, blocks bots/egress abuse)
const audioIpLimiter = createSlidingWindowLimiter(90, 10 * MINUTE_MS);
const audioGlobalUpstreamLimiter = createSlidingWindowLimiter(60, MINUTE_MS);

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

// Answer LRU Cache (up to 1,000 normalized questions, 30-day TTL)
interface CachedAskAnswer {
  data: Record<string, unknown>;
  expiresAt: number;
}
const MAX_ASK_CACHE_ENTRIES = 1000;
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

// Structured Geeta Reflection via Gemini Interactions API (1 fresh question/hr per device + 30-day answer cache + daily global cap)
app.post('/api/ask-gita', smallJsonParser, async (req, res) => {
  const clientIp = getClientIp(req);
  const deviceKey = getDeviceKey(req);

  const burstCheck = askBurstLimiter.consume(clientIp);
  if (!burstCheck.allowed) {
    res.setHeader('Retry-After', String(burstCheck.retryAfterSec));
    return res.status(429).json({
      code: 'RATE_LIMITED',
      retryAfterSec: burstCheck.retryAfterSec,
      error: 'Please pause for a moment before asking again.',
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

  // 1. Check 30-day shared answer cache first (costs 0 AI quota and preserves hourly allowance)
  const cacheKey = normalizeQuestionKey(question);
  const cachedAnswer = getCachedAskAnswer(cacheKey);
  if (cachedAnswer) {
    return res.json({...cachedAnswer, cached: true});
  }

  // 2. Enforce per-device (1/hr, 6/day) and per-IP (4/hr, 15/day) ceilings
  const deviceHourCheck = askDeviceHourLimiter.check(deviceKey);
  if (!deviceHourCheck.allowed) {
    res.setHeader('Retry-After', String(deviceHourCheck.retryAfterSec));
    return res.status(429).json({
      code: 'HOUR_LIMIT_REACHED',
      retryAfterSec: deviceHourCheck.retryAfterSec,
      error: 'You may ask one new personal question each hour to keep Geeta Darshan free for everyone.',
    });
  }

  const ipHourCheck = askIpHourLimiter.check(clientIp);
  if (!ipHourCheck.allowed) {
    res.setHeader('Retry-After', String(ipHourCheck.retryAfterSec));
    return res.status(429).json({
      code: 'HOUR_LIMIT_REACHED',
      retryAfterSec: ipHourCheck.retryAfterSec,
      error: 'You may ask one new personal question each hour to keep Geeta Darshan free for everyone.',
    });
  }

  const deviceDayCheck = askDeviceDayLimiter.check(deviceKey);
  const ipDayCheck = askIpDayLimiter.check(clientIp);
  if (!deviceDayCheck.allowed || !ipDayCheck.allowed) {
    const retryAfterSec = !deviceDayCheck.allowed
      ? deviceDayCheck.retryAfterSec
      : ipDayCheck.retryAfterSec;
    res.setHeader('Retry-After', String(retryAfterSec));
    return res.status(429).json({
      code: 'DAY_LIMIT_REACHED',
      retryAfterSec,
      error: 'You have reached today’s personal question limit. Please return tomorrow or explore the shloks below.',
    });
  }

  // 3. Global free-tier safety valves (per-minute + hard daily cap)
  const globalMinuteCheck = askGlobalMinuteLimiter.check('global');
  if (!globalMinuteCheck.allowed) {
    res.setHeader('Retry-After', String(globalMinuteCheck.retryAfterSec));
    return res.status(503).json({
      code: 'GLOBAL_BUSY',
      retryAfterSec: globalMinuteCheck.retryAfterSec,
      error: 'Many readers are reflecting with Ask Geeta right now. Please try again in a moment.',
    });
  }

  const globalDayCheck = askGlobalDayLimiter.check('global');
  if (!globalDayCheck.allowed) {
    res.setHeader('Retry-After', String(globalDayCheck.retryAfterSec));
    return res.status(503).json({
      code: 'GLOBAL_BUSY',
      retryAfterSec: globalDayCheck.retryAfterSec,
      error: 'Many readers have reflected with Ask Geeta today. Please explore the matching shloks below.',
    });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({
      code: 'SERVICE_UNAVAILABLE',
      error: 'Ask Geeta guidance is temporarily unavailable. Please explore the matching shloks below.',
    });
  }

  // Consume quota right before calling Gemini
  askDeviceHourLimiter.consume(deviceKey);
  askDeviceDayLimiter.consume(deviceKey);
  askIpHourLimiter.consume(clientIp);
  askIpDayLimiter.consume(clientIp);
  askGlobalMinuteLimiter.consume('global');
  askGlobalDayLimiter.consume('global');

  const systemInstruction = `You are a deeply knowledgeable, calm, non-dogmatic scholar of the Shrimad Bhagavad Geeta.
When a person shares a real-life problem, emotional struggle, ethical dilemma, or life question (in English, Hindi, or Hinglish), you must:
1. Gently reflect on their situation through the psychological and philosophical lens of the Bhagavad Geeta (identifying the root inner theme such as attachment to outcomes, fear of loss, ego/pride, anger, confusion of duty, restlessness of mind, or grief).
2. Select 2 to 3 EXACT, authentic, canonical Bhagavad Geeta verses (chapter 1-18, accurate verse number within that chapter) that directly illuminate and comfort this specific situation. Never invent chapter/verse numbers.
3. Provide clear, compassionate, practical guidance grounded in those verses in BOTH natural English and clear, respectful Hindi (Devanagari).
4. Offer a brief reflective contemplation prompt in both English and Hindi.
Keep every field warm, concise, grounded, and non-technical. Always spell "Geeta" with "ee" in English.`;

  try {
    let pending = askInFlight.get(cacheKey);
    if (!pending) {
      pending = (async () => {
        const interaction = await withTimeout(
          ai.interactions.create({
            model: 'gemini-helium',
            system_instruction: systemInstruction,
            generation_config: {
              max_output_tokens: 1024,
            },
            input: `User's question or life dilemma (preferred display mode: ${language}):\n"${question}"`,
            store: false,
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: {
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
                            '2 gentle sentences explaining how this shlok speaks to the situation in English',
                        },
                        relevanceHi: {
                          type: 'string',
                          description:
                            '2 gentle sentences explaining how this shlok speaks to the situation in Hindi (Devanagari)',
                        },
                      },
                      required: ['chapter', 'verse', 'relevanceEn', 'relevanceHi'],
                    },
                  },
                  guidanceEn: {
                    type: 'string',
                    description:
                      'Practical, calm 3-5 sentence guidance applying the shloks to the user situation in English',
                  },
                  guidanceHi: {
                    type: 'string',
                    description:
                      'Practical, calm 3-5 sentence guidance applying the shloks to the user situation in Hindi (Devanagari)',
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
              },
            },
          }),
          25000,
          'Guidance request timed out.',
        );

        const raw = interaction.output_text?.trim();
        if (!raw) {
          throw new Error('Empty guidance response.');
        }
        const parsed = JSON.parse(raw) as Record<string, unknown>;
        setCachedAskAnswer(cacheKey, parsed);
        return parsed;
      })().finally(() => {
        askInFlight.delete(cacheKey);
      });
      askInFlight.set(cacheKey, pending);
    }

    const parsed = await pending;
    return res.json({...parsed, cached: false});
  } catch (error: unknown) {
    console.error('Ask Gita API error:', error);
    const errText = error instanceof Error ? error.message.toLowerCase() : '';
    const isQuotaOrRate =
      errText.includes('429') || errText.includes('quota') || errText.includes('resource_exhausted');
    if (isQuotaOrRate) {
      return res.status(503).json({
        code: 'GLOBAL_BUSY',
        retryAfterSec: 60,
        error: 'Ask Geeta is temporarily busy due to high demand. Please explore the related shloks below.',
      });
    }
    return res.status(500).json({
      code: 'ASK_FAILED',
      error: 'Unable to fetch fresh guidance right now. Please explore the related shloks below or try again shortly.',
    });
  }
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
    app.use(
      express.static(distPath, {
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
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Geeta Darshan server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
