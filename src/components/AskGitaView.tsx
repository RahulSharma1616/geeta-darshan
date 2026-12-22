import React, {useEffect, useRef, useState} from 'react';
import {
  Bookmark,
  ChevronRight,
  Loader2,
  Mic,
  Pause,
  Play,
  Send,
  Square,
  Trash2,
  WifiOff,
} from 'lucide-react';
import {MOOD_TOPICS, STARTER_PROBLEMS} from '../data/moodTopics';
import {getStrings} from '../data/uiStrings';
import {useOnlineStatus} from '../hooks/usePWAInstall';
import type {AskGitaEntry, GitaVerse, ReadingPreferences} from '../types/gita';
import type {HumanAudioState} from '../hooks/useHumanAudio';

const GUIDANCE_ART_PATH = '/src/assets/images/gita_guidance_sanskrit_1797762632546.jpg';
const MAX_QUESTION_CHARS = 600;

const TOPIC_KEYWORDS: Record<string, string[]> = {
  anxiety: ['anxiet', 'worry', 'worried', 'fear', 'scared', 'stress', 'nervous', 'panic', 'uncertain', 'चिंता', 'भय', 'डर', 'तनाव'],
  anger: ['anger', 'angry', 'temper', 'rage', 'frustrat', 'irritat', 'क्रोध', 'गुस्सा', 'आवेग'],
  duty: ['duty', 'work', 'career', 'job', 'result', 'fruit', 'outcome', 'responsib', 'family', 'karma', 'कर्म', 'कर्तव्य', 'परिणाम', 'फल', 'परिवार'],
  focus: ['focus', 'distract', 'wander', 'disciplin', 'habit', 'lazy', 'procrastin', 'mind', 'मन', 'एकाग्र', 'ध्यान', 'अनुशासन', 'भटक'],
  detachment: ['attach', 'let go', 'letting go', 'expect', 'cling', 'jealous', 'ego', 'मोह', 'आसक्ति', 'अपेक्षा', 'अहंकार'],
  courage: ['courage', 'doubt', 'confiden', 'fail', 'failure', 'hard', 'tough', 'decision', 'साहस', 'धैर्य', 'संकट', 'निर्णय', 'संदेह'],
  grief: ['grief', 'loss', 'sad', 'depress', 'death', 'heartbreak', 'alone', 'lonely', 'change', 'शोक', 'दुख', 'वियोग', 'अकेला'],
  peace: ['peace', 'calm', 'still', 'restless', 'sleep', 'overwhelm', 'शांति', 'अशांत', 'सुकून'],
};

function normalizeQ(text: string): string {
  return text
    .toLowerCase()
    .replace(/[?!.,।|"'`~()[\]{}]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function findOfflineFallbackVerses(
  query: string,
  versesById: Map<string, GitaVerse>,
): GitaVerse[] {
  const lower = query.toLowerCase();
  let bestTopic = MOOD_TOPICS[0];
  let bestScore = 0;

  for (const topic of MOOD_TOPICS) {
    const words = TOPIC_KEYWORDS[topic.id] || [];
    let score = 0;
    for (const kw of words) {
      if (lower.includes(kw)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestTopic = topic;
    }
  }

  // Default to Karma Yoga / Inner Peace core shloks if no keyword matched
  const fallbackIds =
    bestScore > 0 ? bestTopic.verseIds.slice(0, 3) : ['2.47', '2.14', '6.35'];

  return fallbackIds
    .map(id => versesById.get(id))
    .filter((v): v is GitaVerse => Boolean(v));
}

interface AskGitaViewProps {
  versesById: Map<string, GitaVerse>;
  prefs: ReadingPreferences;
  qaHistory: AskGitaEntry[];
  onAddQaEntry: (entry: AskGitaEntry) => void;
  onDeleteQaEntry: (id: string) => void;
  onOpenVerse: (verse: GitaVerse) => void;
  bookmarkSet: Set<string>;
  onToggleBookmark: (verseId: string) => void;
  audioState: HumanAudioState;
  onPlayVerse: (verse: GitaVerse) => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

const CLIENT_ID_KEY = 'geeta-darshan:client-id';

function getAnonymousClientId(): string {
  if (typeof window === 'undefined') return 'server';
  try {
    const existing = window.localStorage.getItem(CLIENT_ID_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
      return existing;
    }
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '')
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
    window.localStorage.setItem(CLIENT_ID_KEY, generated);
    return generated;
  } catch {
    return 'anonymous';
  }
}

export const AskGitaView: React.FC<AskGitaViewProps> = ({
  versesById,
  prefs,
  qaHistory,
  onAddQaEntry,
  onDeleteQaEntry,
  onOpenVerse,
  bookmarkSet,
  onToggleBookmark,
  audioState,
  onPlayVerse,
}) => {
  const isOnline = useOnlineStatus();
  const t = getStrings(prefs.uiLocale);
  const isHiUi = prefs.uiLocale === 'hi';

  const [question, setQuestion] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [voiceLang, setVoiceLang] = useState<'hi-IN' | 'en-IN'>(() =>
    prefs.uiLocale === 'hi' || prefs.language === 'hi' ? 'hi-IN' : 'en-IN',
  );
  const [error, setError] = useState<string | null>(null);
  const [fallbackVerses, setFallbackVerses] = useState<GitaVerse[]>([]);
  const [activeEntryId, setActiveEntryId] = useState<string | null>(
    qaHistory[0]?.id || null,
  );
  const [imgError, setImgError] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const baseTextRef = useRef('');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (prefs.uiLocale === 'hi' || prefs.language === 'hi') {
      setVoiceLang('hi-IN');
    }
  }, [prefs.uiLocale, prefs.language]);

  const activeEntry =
    qaHistory.find(e => e.id === activeEntryId) || qaHistory[0] || null;

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore teardown errors on already-stopped recognition instances
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recognitionRef.current) {
      const activeRec = recognitionRef.current;
      recognitionRef.current = null;
      try {
        activeRec.stop();
      } catch {
        // Ignore stop errors if already ended
      }
    }
    setIsRecording(false);
  };

  const handleToggleVoiceAsk = () => {
    setError(null);

    if (isRecording) {
      stopRecording();
      return;
    }

    const SpeechRecognitionCtor = getSpeechRecognitionCtor();
    if (!SpeechRecognitionCtor) {
      setError(t.ask.micUnsupportedError);
      return;
    }

    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = voiceLang;
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      baseTextRef.current = question.trim();

      recognition.onresult = event => {
        let finalText = '';
        let interimText = '';
        for (let i = 0; i < event.results.length; i += 1) {
          const result = event.results[i];
          const text = result?.[0]?.transcript || '';
          if (result?.isFinal) {
            finalText += text;
          } else {
            interimText += text;
          }
        }
        const spoken = `${finalText}${interimText}`.replace(/\s+/g, ' ').trim();
        const combined = baseTextRef.current
          ? `${baseTextRef.current} ${spoken}`.trim()
          : spoken;
        setQuestion(combined.slice(0, MAX_QUESTION_CHARS));
      };

      recognition.onerror = event => {
        if (timerRef.current) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        recognitionRef.current = null;
        setIsRecording(false);

        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setError(t.ask.micPermissionError);
        } else if (event.error === 'network') {
          setError(t.ask.offlineError);
        } else if (event.error === 'no-speech' || event.error === 'aborted') {
          // Quietly stop without alarming the user
        } else {
          setError(
            isHiUi
              ? 'आवाज़ स्पष्ट सुनाई नहीं दी। कृपया दोबारा प्रयास करें या अपना प्रश्न टाइप करें।'
              : 'Could not catch your voice clearly. Please try again or type your question.',
          );
        }
      };

      recognition.onend = () => {
        if (timerRef.current) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        recognitionRef.current = null;
        setIsRecording(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
      setRecordingSec(0);
      setIsRecording(true);
      timerRef.current = window.setInterval(() => {
        setRecordingSec(prev => {
          if (prev >= 44) {
            stopRecording();
            return 45;
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      setError(t.ask.micPermissionError);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isRecording) {
      stopRecording();
      return;
    }
    const trimmed = question.trim();
    if (!trimmed || trimmed.length < 4) {
      setError(t.ask.shortError);
      return;
    }
    if (trimmed.length > MAX_QUESTION_CHARS) {
      setError(t.ask.tooLongError);
      return;
    }

    // If this exact question is already in the user's saved history, open it instantly at zero cost
    const normalizedInput = normalizeQ(trimmed);
    const existingLocal = qaHistory.find(item => normalizeQ(item.question) === normalizedInput);
    if (existingLocal) {
      setError(null);
      setFallbackVerses([]);
      setActiveEntryId(existingLocal.id);
      setQuestion('');
      return;
    }

    if (!isOnline) {
      setError(t.ask.offlineError);
      setFallbackVerses(findOfflineFallbackVerses(trimmed, versesById));
      return;
    }

    setError(null);
    setFallbackVerses([]);
    setIsSubmitting(true);

    const controller = new AbortController();
    const abortTimer = window.setTimeout(() => controller.abort(), 30_000);

    try {
      const response = await fetch('/api/ask-gita', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'X-Geeta-Client-Id': getAnonymousClientId(),
        },
        body: JSON.stringify({
          question: trimmed,
          language: prefs.language,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setFallbackVerses(findOfflineFallbackVerses(trimmed, versesById));
        if (data?.code === 'WINDOW_LIMIT_REACHED' || data?.code === 'HOUR_LIMIT_REACHED') {
          const mins = Math.max(1, Math.ceil((Number(data.retryAfterSec) || 60) / 60));
          setError(t.ask.hourLimitError(mins));
          return;
        }
        if (data?.code === 'DAY_LIMIT_REACHED') {
          setError(t.ask.dayLimitError);
          return;
        }
        if (data?.code === 'GLOBAL_BUSY' || data?.code === 'SERVICE_UNAVAILABLE') {
          setError(t.ask.busyError);
          return;
        }
        throw new Error(data?.error || t.ask.busyError);
      }

      const entry: AskGitaEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        question: trimmed,
        createdAt: new Date().toISOString(),
        problemTitleEn: data.problemTitleEn || 'Guidance from the Bhagavad Geeta',
        problemTitleHi: data.problemTitleHi || 'भगवद्गीता से मार्गदर्शन',
        innerConflictConcept: data.innerConflictConcept || 'Dharma & Equanimity',
        destructuredPointsEn: Array.isArray(data.destructuredPointsEn)
          ? data.destructuredPointsEn
          : [],
        destructuredPointsHi: Array.isArray(data.destructuredPointsHi)
          ? data.destructuredPointsHi
          : [],
        matchedVerses: Array.isArray(data.matchedVerses) ? data.matchedVerses : [],
        guidanceEn: data.guidanceEn || '',
        guidanceHi: data.guidanceHi || '',
        contemplationEn: data.contemplationEn || '',
        contemplationHi: data.contemplationHi || '',
      };

      onAddQaEntry(entry);
      setActiveEntryId(entry.id);
      setFallbackVerses([]);
      setQuestion('');
    } catch (err) {
      setFallbackVerses(findOfflineFallbackVerses(trimmed, versesById));
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      setError(isAbort ? t.ask.busyError : err instanceof Error ? err.message : t.ask.busyError);
    } finally {
      window.clearTimeout(abortTimer);
      setIsSubmitting(false);
    }
  };

  const showHindiContent = prefs.language === 'both' || prefs.language === 'hi' || isHiUi;
  const showEnglishContent =
    prefs.language === 'both' || (prefs.language === 'en' && !isHiUi) || prefs.language === 'en';

  return (
    <div className="space-y-10">
      {/* Editorial Intro Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium tracking-wide leading-relaxed text-[var(--text-muted)]">
              {t.ask.kicker.split(' · ').map((part, idx, arr) => (
                <React.Fragment key={idx}>
                  <span>{part}</span>
                  {idx < arr.length - 1 && (
                    <span aria-hidden="true" className="opacity-45">
                      ·
                    </span>
                  )}
                </React.Fragment>
              ))}
            </p>
            <h1
              className={`${
                isHiUi ? 'font-devanagari' : 'font-display'
              } text-3xl sm:text-5xl font-semibold text-[var(--text-primary)] leading-[1.15]`}
            >
              {t.ask.title}
            </h1>
            <p className="text-sm sm:text-[15px] leading-relaxed text-[var(--text-secondary)] max-w-xl">
              {t.ask.subtitle}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <label htmlFor="ask-gita-input" className="sr-only">
              {t.ask.title}
            </label>
            <div className="relative">
              <textarea
                id="ask-gita-input"
                rows={3}
                maxLength={MAX_QUESTION_CHARS}
                value={question}
                onChange={e => setQuestion(e.target.value)}
                placeholder={t.ask.placeholder}
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-3 text-sm sm:text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
              {question.length >= 450 && (
                <span className="absolute bottom-2.5 right-3 text-[11px] tabular-nums text-[var(--text-muted)]">
                  {question.length}/{MAX_QUESTION_CHARS}
                </span>
              )}
            </div>

            {isRecording && (
              <p role="status" className="text-xs font-medium text-[var(--accent-primary)] tabular-nums">
                {t.ask.recordingHint(recordingSec, voiceLang === 'hi-IN' ? 'हिन्दी' : 'English')}
              </p>
            )}

            {error && (
              <p role="alert" className="text-xs font-medium text-[var(--accent-primary)]">
                {error}
              </p>
            )}

            <div className="flex flex-col-reverse sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3 pt-1">
              {!isOnline ? (
                <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                  <WifiOff className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                  <span>{t.ask.offlineHint}</span>
                </span>
              ) : (
                <span className="text-xs text-[var(--text-muted)]">
                  {t.ask.savedLocallyHint}
                </span>
              )}

              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center sm:justify-end gap-2.5 w-full sm:w-auto sm:ml-auto">
                {/* Browser Speech-to-Text Microphone + Voice Language Switch */}
                <div className="flex items-stretch gap-1.5 w-full sm:w-auto">
                  <div
                    role="group"
                    aria-label={t.ask.voiceLangAria}
                    className="inline-flex items-center p-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] shrink-0"
                  >
                    <button
                      type="button"
                      disabled={isRecording || isSubmitting}
                      onClick={() => setVoiceLang('hi-IN')}
                      aria-pressed={voiceLang === 'hi-IN'}
                      className={`min-h-[34px] px-2.5 rounded-md text-xs font-medium font-devanagari transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                        voiceLang === 'hi-IN'
                          ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      हिन्दी
                    </button>
                    <button
                      type="button"
                      disabled={isRecording || isSubmitting}
                      onClick={() => setVoiceLang('en-IN')}
                      aria-pressed={voiceLang === 'en-IN'}
                      className={`min-h-[34px] px-2.5 rounded-md text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                        voiceLang === 'en-IN'
                          ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      EN
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleToggleVoiceAsk}
                    disabled={isSubmitting}
                    aria-label={isRecording ? t.ask.stopRecording : t.ask.speakButton}
                    className={`flex-1 sm:flex-initial min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed ${
                      isRecording
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
                    }`}
                  >
                    {isRecording ? (
                      <Square className="w-4 h-4 fill-current shrink-0" />
                    ) : (
                      <Mic className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                    )}
                    <span>{isRecording ? t.ask.stopRecording : t.ask.speakButton}</span>
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || isRecording}
                  className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-medium text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                      <span>{t.ask.submitting}</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 shrink-0" />
                      <span>{t.ask.submit}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>

        <div className="lg:col-span-5">
          <div className="h-52 sm:h-60 lg:h-full min-h-[210px] rounded-2xl overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            {!imgError ? (
              <img
                src={GUIDANCE_ART_PATH}
                alt="Editorial artwork of a warm clay oil diya lamp illuminating palm-leaf manuscripts"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center p-6 text-center bg-gradient-to-br from-[var(--bg-surface)] to-[var(--accent-soft)]">
                <p className="font-display italic text-xl text-[var(--text-secondary)]">
                  {isHiUi
                    ? '“कर्मण्येवाधिकारस्ते मा फलेषु कदाचन।”'
                    : '“You have a right to action alone, never to its fruits.”'}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Starter Prompts */}
      <section className="space-y-3">
        <p className="text-xs font-medium text-[var(--text-muted)]">
          {t.ask.commonDilemmas}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {STARTER_PROBLEMS.map((item, idx) => {
            const useHi = isHiUi || prefs.language === 'hi';
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setQuestion(useHi ? item.hi : item.en)}
                className="text-left rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-3.5 text-sm text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <span className={useHi ? 'font-devanagari' : ''}>
                  {useHi ? item.hi : item.en}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Instant Offline Matching Shloks Fallback (when rate-limited, busy, or offline) */}
      {fallbackVerses.length > 0 && (
        <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 sm:p-6 space-y-4">
          <div>
            <h2
              className={`${
                isHiUi ? 'font-devanagari text-xl' : 'font-display text-2xl'
              } font-semibold text-[var(--text-primary)]`}
            >
              {t.ask.fallbackHeading}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
              {t.ask.fallbackSubtext}
            </p>
          </div>

          <div className="divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)]">
            {fallbackVerses.map(verseObj => {
              const isPlaying =
                audioState.activeVerseId === verseObj.id && audioState.isPlaying;
              return (
                <div
                  key={verseObj.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => onOpenVerse(verseObj)}
                    className="text-left flex-1 min-w-0 cursor-pointer group space-y-1.5"
                  >
                    <p className="text-xs font-semibold text-[var(--accent-primary)] tabular-nums">
                      {t.ask.verseRef(verseObj.chapter, verseObj.verse)}
                    </p>
                    <p className="font-devanagari text-base text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                      {verseObj.sanskrit.replace(/\n+/g, ' ')}
                    </p>
                    {showHindiContent && (
                      <p className="font-devanagari text-sm text-[var(--text-secondary)] line-clamp-2">
                        {verseObj.hindi}
                      </p>
                    )}
                    {showEnglishContent && (
                      <p className="text-sm text-[var(--text-muted)] line-clamp-2">
                        {verseObj.english}
                      </p>
                    )}
                  </button>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onPlayVerse(verseObj)}
                      className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                        isPlaying
                          ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                      }`}
                    >
                      {isPlaying ? (
                        <Pause className="w-3.5 h-3.5" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                      <span>{isPlaying ? t.today.playing : t.today.listen}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenVerse(verseObj)}
                      className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--accent-primary)] hover:bg-[var(--accent-soft)] cursor-pointer whitespace-nowrap"
                    >
                      <span>{t.ask.readShlok}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Active Guidance Result */}
      {activeEntry && (
        <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 sm:p-6 md:p-8 space-y-6 sm:space-y-7">
          <div className="flex items-start justify-between gap-3 sm:gap-4 pb-5 border-b border-[var(--border-hairline)]">
            <div className="space-y-1.5 max-w-2xl min-w-0 flex-1">
              <p className="text-xs font-medium text-[var(--accent-primary)]">
                {t.ask.rootConflict} · {activeEntry.innerConflictConcept}
              </p>
              <h2
                className={`${
                  isHiUi ? 'font-devanagari' : 'font-display'
                } text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]`}
              >
                {isHiUi || prefs.language === 'hi'
                  ? activeEntry.problemTitleHi
                  : activeEntry.problemTitleEn}
              </h2>
              {prefs.language === 'both' && !isHiUi && activeEntry.problemTitleHi && (
                <p className="font-devanagari text-base text-[var(--text-secondary)]">
                  {activeEntry.problemTitleHi}
                </p>
              )}
              <p className="text-xs text-[var(--text-muted)] pt-1 italic">
                {t.ask.yourQuestion} &ldquo;{activeEntry.question}&rdquo;
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                const nextEntry = qaHistory.find(item => item.id !== activeEntry.id);
                onDeleteQaEntry(activeEntry.id);
                setActiveEntryId(nextEntry?.id || null);
              }}
              aria-label="Delete saved guidance"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-surface)] cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          {/* Step 1: Problem Destructured */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">{t.ask.step1}</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(isHiUi || prefs.language === 'hi'
                ? activeEntry.destructuredPointsHi
                : activeEntry.destructuredPointsEn
              ).map((point, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4"
                >
                  <p className="text-xs font-medium text-[var(--text-muted)] tabular-nums mb-1.5">
                    {t.ask.insightLabel(idx + 1)}
                  </p>
                  <p
                    className={`text-sm leading-relaxed text-[var(--text-primary)] ${
                      isHiUi || prefs.language === 'hi' ? 'font-devanagari' : ''
                    }`}
                  >
                    {point}
                  </p>
                  {prefs.language === 'both' && !isHiUi && activeEntry.destructuredPointsHi[idx] && (
                    <p className="font-devanagari text-xs leading-relaxed text-[var(--text-muted)] mt-2 pt-2 border-t border-[var(--border-hairline)]">
                      {activeEntry.destructuredPointsHi[idx]}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Step 2: Matched Shloks from Local Corpus */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">{t.ask.step2}</h3>
            <div className="divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
              {activeEntry.matchedVerses.map((mv, idx) => {
                const verseKey = `${mv.chapter}.${mv.verse}`;
                const verseObj = versesById.get(verseKey);
                const isBookmarked = verseObj ? bookmarkSet.has(verseObj.id) : false;
                const isPlaying =
                  verseObj &&
                  audioState.activeVerseId === verseObj.id &&
                  audioState.isPlaying;

                return (
                  <div key={`${verseKey}-${idx}`} className="py-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs font-semibold text-[var(--accent-primary)] tabular-nums">
                        {t.ask.verseRef(mv.chapter, mv.verse)}
                      </p>
                      {verseObj && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onPlayVerse(verseObj)}
                            className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                              isPlaying
                                ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                                : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                            }`}
                          >
                            {isPlaying ? (
                              <Pause className="w-3.5 h-3.5" />
                            ) : (
                              <Play className="w-3.5 h-3.5" />
                            )}
                            <span>{isPlaying ? t.today.playing : t.today.listen}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleBookmark(verseObj.id)}
                            aria-label={`Bookmark verse ${verseObj.id}`}
                            className={`min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border cursor-pointer ${
                              isBookmarked
                                ? 'border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                                : 'border-[var(--border-hairline)] text-[var(--text-muted)]'
                            }`}
                          >
                            <Bookmark
                              className="w-4 h-4"
                              fill={isBookmarked ? 'currentColor' : 'none'}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenVerse(verseObj)}
                            className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--accent-primary)] hover:bg-[var(--accent-soft)] cursor-pointer whitespace-nowrap"
                          >
                            <span>{t.ask.readShlok}</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {verseObj && (
                      <p className="font-devanagari text-base sm:text-lg text-[var(--text-primary)] whitespace-pre-line">
                        {verseObj.sanskrit}
                      </p>
                    )}

                    {showHindiContent && (
                      <p className="font-devanagari text-sm leading-relaxed text-[var(--text-primary)]">
                        {mv.relevanceHi}
                      </p>
                    )}
                    {showEnglishContent && (
                      <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                        {mv.relevanceEn}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Step 3: Practical Answer as per Gita */}
          <div className="space-y-4 max-w-3xl">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">{t.ask.step3}</h3>
            {showHindiContent && (
              <p className="font-devanagari text-[15px] leading-relaxed text-[var(--text-primary)]">
                {activeEntry.guidanceHi}
              </p>
            )}
            {showEnglishContent && (
              <p className="text-[15px] leading-relaxed text-[var(--text-secondary)]">
                {activeEntry.guidanceEn}
              </p>
            )}
          </div>

          {/* Contemplation Prompt */}
          <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 space-y-1.5">
            <p className="text-xs font-medium text-[var(--text-muted)]">
              {t.ask.contemplation}
            </p>
            {showHindiContent && (
              <p className="font-devanagari text-base sm:text-lg text-[var(--text-primary)]">
                {activeEntry.contemplationHi}
              </p>
            )}
            {showEnglishContent && (
              <p className="font-display italic text-xl text-[var(--text-secondary)]">
                {activeEntry.contemplationEn}
              </p>
            )}
          </div>
        </section>
      )}

      {/* Past Saved Guidance List */}
      {qaHistory.length > 1 && (
        <section className="space-y-3">
          <h3 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
            {t.ask.previousQuestions(qaHistory.length)}
          </h3>
          <div className="divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
            {qaHistory.map(entry => {
              const selected = activeEntry?.id === entry.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setActiveEntryId(entry.id)}
                  className={`w-full text-left py-3.5 px-3 rounded-lg flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[var(--bg-surface)]'
                      : 'hover:bg-[var(--bg-surface)]/50'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                      {isHiUi || prefs.language === 'hi'
                        ? entry.problemTitleHi
                        : entry.problemTitleEn}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] truncate mt-0.5">
                      {entry.innerConflictConcept} ·{' '}
                      {entry.matchedVerses.map(v => `${v.chapter}.${v.verse}`).join(', ')}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Calm Spiritual Reflection Disclaimer */}
      <p className="text-xs leading-relaxed text-[var(--text-muted)] pt-2 border-t border-[var(--border-hairline)]">
        {t.ask.reflectionDisclaimer}
      </p>
    </div>
  );
};
