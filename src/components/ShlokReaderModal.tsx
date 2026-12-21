import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  HardDriveDownload,
  Loader2,
  MessageCircle,
  Pause,
  Play,
  Repeat,
  Volume2,
  X,
} from 'lucide-react';
import {getStrings} from '../data/uiStrings';
import type {
  GitaChapter,
  GitaVerse,
  ReadingPreferences,
  VerseNote,
} from '../types/gita';
import type {HumanAudioState} from '../hooks/useHumanAudio';
import {ShlokShareCardModal} from './ShlokShareCardModal';

interface ShlokReaderModalProps {
  verse: GitaVerse | null;
  chapter?: GitaChapter;
  totalVerses: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  hasPrev: boolean;
  hasNext: boolean;
  prefs: ReadingPreferences;
  isBookmarked: boolean;
  isRead: boolean;
  note?: VerseNote;
  onToggleBookmark: (verseId: string) => void;
  onToggleRead: (verseId: string) => void;
  onSaveNote: (verseId: string, text: string) => void;
  audioState: HumanAudioState;
  onPlayVerse: (verse: GitaVerse) => void;
  onSeekAudio: (time: number) => void;
  onSetPlaybackRate: (rate: number) => void;
  onToggleLoop: () => void;
  checkIsCached: (audioUrl: string) => Promise<boolean>;
}

const FONT_SIZE_CLASSES = {
  sm: {sanskrit: 'text-lg sm:text-xl', body: 'text-sm'},
  md: {sanskrit: 'text-xl sm:text-2xl', body: 'text-[15px] sm:text-base'},
  lg: {sanskrit: 'text-2xl sm:text-[27px]', body: 'text-base sm:text-lg'},
  xl: {sanskrit: 'text-[26px] sm:text-3xl', body: 'text-lg sm:text-xl'},
};

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function parseCombinedAudioRange(
  audioUrl: string,
): {chapter: number; start: number; end: number} | null {
  const match = audioUrl.match(/(\d+)_(\d+)-(\d+)\.mp3(?:[?#].*)?$/i);
  if (!match) return null;
  const chapter = Number.parseInt(match[1], 10);
  const start = Number.parseInt(match[2], 10);
  const end = Number.parseInt(match[3], 10);
  if (!Number.isFinite(chapter) || !Number.isFinite(start) || !Number.isFinite(end)) {
    return null;
  }
  return {chapter, start, end};
}

export const ShlokReaderModal: React.FC<ShlokReaderModalProps> = ({
  verse,
  chapter,
  totalVerses,
  onClose,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
  prefs,
  isBookmarked,
  isRead,
  note,
  onToggleBookmark,
  onToggleRead,
  onSaveNote,
  audioState,
  onPlayVerse,
  onSeekAudio,
  onSetPlaybackRate,
  onToggleLoop,
  checkIsCached,
}) => {
  const [noteDraft, setNoteDraft] = useState(note?.text || '');
  const [noteToastState, setNoteToastState] = useState<'idle' | 'saved' | 'cleared'>('idle');
  const [copiedToast, setCopiedToast] = useState(false);
  const [shareCardOpen, setShareCardOpen] = useState(false);
  const [showWords, setShowWords] = useState(prefs.showWordMeanings);
  const [isVerseCached, setIsVerseCached] = useState(false);
  const [autoMarkRead, setAutoMarkRead] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem('geeta-darshan:auto-mark-read') === '1';
    } catch {
      return false;
    }
  });

  const touchStartRef = useRef<{x: number; y: number; time: number} | null>(null);

  const t = getStrings(prefs.uiLocale);
  const isHiUi = prefs.uiLocale === 'hi';

  const handleToggleAutoMarkRead = () => {
    setAutoMarkRead(prev => {
      const next = !prev;
      try {
        window.localStorage.setItem('geeta-darshan:auto-mark-read', next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleAdvanceNext = useCallback(() => {
    if (!hasNext) return;
    if (autoMarkRead && verse && !isRead) {
      onToggleRead(verse.id);
    }
    onNext();
  }, [hasNext, autoMarkRead, verse, isRead, onToggleRead, onNext]);

  // Reset UI states only when switching to a different verse
  useEffect(() => {
    setNoteDraft(note?.text || '');
    setNoteToastState('idle');
    setCopiedToast(false);
    setShareCardOpen(false);
  }, [verse?.id]);

  // Keep draft synced if the saved note updates externally (e.g. cloud restore)
  useEffect(() => {
    setNoteDraft(note?.text || '');
  }, [note?.text]);

  useEffect(() => {
    setShowWords(prefs.showWordMeanings);
  }, [prefs.showWordMeanings, verse?.id]);

  useEffect(() => {
    if (!verse) return;
    let active = true;
    checkIsCached(verse.audioUrl).then(cached => {
      if (active) setIsVerseCached(cached);
    });
    return () => {
      active = false;
    };
  }, [verse, checkIsCached, audioState.isCachedOffline, audioState.isPlaying]);

  useEffect(() => {
    if (!verse) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (shareCardOpen) {
          setShareCardOpen(false);
        } else {
          onClose();
        }
        return;
      }
      if (shareCardOpen) return;
      if (
        document.activeElement?.tagName === 'TEXTAREA' ||
        document.activeElement?.tagName === 'INPUT'
      ) {
        return;
      }
      if (e.key === 'ArrowLeft' && hasPrev) onPrev();
      if (e.key === 'ArrowRight' && hasNext) handleAdvanceNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [verse, shareCardOpen, onClose, onPrev, handleAdvanceNext, hasPrev, hasNext]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (shareCardOpen || e.touches.length !== 1) return;
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.closest('input') ||
        target.closest('textarea') ||
        target.closest('select') ||
        target.closest('button') ||
        target.closest('a'))
    ) {
      touchStartRef.current = null;
      return;
    }
    const touch = e.touches[0];
    touchStartRef.current = {x: touch.clientX, y: touch.clientY, time: Date.now()};
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || shareCardOpen || e.changedTouches.length !== 1) return;
    const selectedText = window.getSelection?.()?.toString()?.trim();
    if (selectedText) return;

    const touch = e.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    const elapsed = Date.now() - start.time;

    if (elapsed > 650) return;
    if (Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 1.4) return;

    if (dx < 0 && hasNext) {
      handleAdvanceNext();
    } else if (dx > 0 && hasPrev) {
      onPrev();
    }
  };

  if (!verse) return null;

  const isThisAudio = audioState.activeVerseId === verse.id;
  const isPlayingThis = isThisAudio && audioState.isPlaying;
  const isLoadingThis = isThisAudio && audioState.isLoading;
  const currentTime = isThisAudio ? audioState.currentTime : 0;
  const duration = isThisAudio ? audioState.duration : 0;
  const combinedRange = parseCombinedAudioRange(verse.audioUrl);
  const sizeClass = FONT_SIZE_CLASSES[prefs.fontSize];

  const handleSaveNote = () => {
    const trimmed = noteDraft.trim();
    onSaveNote(verse.id, trimmed);
    setNoteDraft(trimmed);
    setNoteToastState(trimmed ? 'saved' : 'cleared');
    window.setTimeout(() => {
      setNoteToastState(prev => (prev === 'idle' ? 'idle' : 'idle'));
    }, 2500);
  };

  const appUrl = typeof window !== 'undefined' ? window.location.origin : '';

  const shareLines: string[] = [
    `*${t.reader.shareTitle(verse.chapter, verse.verse)}*`,
    '',
    verse.sanskrit.trim(),
  ];

  if ((prefs.language === 'both' || prefs.language === 'hi') && verse.hindi) {
    shareLines.push('', `*हिन्दी भावार्थ:*`, verse.hindi.trim());
  }
  if ((prefs.language === 'both' || prefs.language === 'en') && verse.english) {
    shareLines.push('', `*English Meaning:*`, verse.english.trim());
  }
  shareLines.push(
    '',
    isHiUi
      ? `आशा है यह श्लोक आपके दिन में शांति लाए। गीता दर्शन पर सभी 18 अध्याय पढ़ें:`
      : `May this shlok bring peace to your day. Read and listen on Geeta Darshan:`,
    appUrl || t.reader.shareFooter,
  );

  const shareText = shareLines.join('\n');
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  const handleCopyShlok = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareText);
      } else {
        const area = document.createElement('textarea');
        area.value = shareText;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        document.body.removeChild(area);
      }
      setCopiedToast(true);
      window.setTimeout(() => setCopiedToast(false), 2200);
    } catch {
      // Fallback copy if clipboard permission is blocked in iframe
      const area = document.createElement('textarea');
      area.value = shareText;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand('copy');
        setCopiedToast(true);
        window.setTimeout(() => setCopiedToast(false), 2200);
      } finally {
        document.body.removeChild(area);
      }
    }
  };

  const wordPairs = verse.word_meanings
    ? verse.word_meanings
        .split(';')
        .map(s => s.trim())
        .filter(Boolean)
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/55 backdrop-blur-xs md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Bhagavad Geeta Chapter ${verse.chapter} Verse ${verse.verse}`}
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full md:max-w-3xl max-h-[94dvh] md:max-h-[90dvh] flex flex-col rounded-t-3xl md:rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 sm:px-7 py-4 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] shrink-0">
          <div className="min-w-0">
            <p className="text-xs text-[var(--text-muted)] tabular-nums truncate">
              {t.reader.chapterVerse(
                verse.chapter,
                verse.verse,
                chapter ? (isHiUi ? chapter.name : chapter.name_translation) : '',
              )}
            </p>
            {chapter && (
              <h2
                className={`${
                  isHiUi ? 'font-devanagari text-lg sm:text-xl' : 'font-display text-xl sm:text-2xl'
                } font-semibold text-[var(--text-primary)] truncate`}
              >
                {isHiUi ? chapter.name : chapter.name_transliterated}
              </h2>
            )}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onToggleBookmark(verse.id)}
              aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark this shlok'}
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                isBookmarked
                  ? 'text-[var(--accent-primary)] bg-[var(--accent-soft)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
              }`}
            >
              <Bookmark className="w-5 h-5" fill={isBookmarked ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.sources.close}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="overflow-y-auto px-5 sm:px-8 py-6 sm:py-8 space-y-7 flex-1"
        >
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-xs text-[var(--text-muted)] tabular-nums mb-4">
              {t.reader.shlokOfTotal(verse.index, totalVerses, verse.id)}
            </p>
            <div
              className={`font-devanagari ${sizeClass.sanskrit} font-medium text-[var(--text-primary)] whitespace-pre-line`}
            >
              {verse.sanskrit}
            </div>

            {prefs.showTransliteration && verse.transliteration && (
              <p className="mt-5 font-display italic text-base sm:text-lg leading-relaxed text-[var(--text-secondary)] whitespace-pre-line">
                {verse.transliteration}
              </p>
            )}
          </div>

          <div className="max-w-2xl mx-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => onPlayVerse(verse)}
                  aria-label={isPlayingThis ? 'Pause recitation' : 'Play human recitation'}
                  className="min-h-[46px] min-w-[46px] rounded-full bg-[var(--accent-primary)] text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  {isLoadingThis ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : isPlayingThis ? (
                    <Pause className="w-5 h-5" />
                  ) : (
                    <Play className="w-5 h-5 ml-0.5" />
                  )}
                </button>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[var(--text-primary)] flex items-center gap-1.5">
                    <Volume2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                    <span className="truncate">{t.reader.humanChanting}</span>
                  </p>
                  <p className="text-xs text-[var(--text-muted)] tabular-nums mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                    <span>
                      {isThisAudio && duration > 0
                        ? `${formatTime(currentTime)} / ${formatTime(duration)}`
                        : combinedRange
                          ? t.reader.combinedChanting(
                              combinedRange.chapter,
                              combinedRange.start,
                              combinedRange.end,
                            )
                          : t.reader.recordedHuman}
                    </span>
                    {isThisAudio && duration > 0 && combinedRange && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          {t.reader.combinedChanting(
                            combinedRange.chapter,
                            combinedRange.start,
                            combinedRange.end,
                          )}
                        </span>
                      </>
                    )}
                    {isVerseCached && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-[var(--accent-indigo)]">
                          <HardDriveDownload className="w-3 h-3" />
                          {t.reader.savedOffline}
                        </span>
                      </>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {[0.75, 1, 1.25].map(rate => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => onSetPlaybackRate(rate)}
                    className={`min-h-[36px] px-2.5 rounded-lg text-xs font-medium tabular-nums whitespace-nowrap transition-colors cursor-pointer ${
                      audioState.playbackRate === rate
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {rate}x
                  </button>
                ))}
                <button
                  type="button"
                  onClick={onToggleLoop}
                  aria-label="Repeat shlok recitation"
                  className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                    audioState.loop
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Repeat className="w-4 h-4" />
                </button>
              </div>
            </div>

            {isThisAudio && duration > 0 && (
              <div className="mt-3.5">
                <input
                  type="range"
                  min={0}
                  max={duration}
                  step={0.1}
                  value={currentTime}
                  onChange={e => onSeekAudio(Number(e.target.value))}
                  aria-label="Recitation playback position"
                  className="w-full accent-[var(--accent-primary)] cursor-pointer h-1.5"
                />
              </div>
            )}

            {isThisAudio && audioState.error && (
              <p className="mt-3 text-xs text-[var(--accent-primary)]">{audioState.error}</p>
            )}
          </div>

          <hr className="border-[var(--border-hairline)] max-w-2xl mx-auto" />

          <div className="max-w-2xl mx-auto space-y-6">
            {(prefs.language === 'both' || prefs.language === 'hi') && verse.hindi && (
              <div>
                <p className="text-xs font-medium text-[var(--text-muted)] mb-2">
                  {t.reader.hindiMeaningHeader}
                </p>
                <p
                  className={`font-devanagari ${sizeClass.body} leading-relaxed text-[var(--text-primary)]`}
                >
                  {verse.hindi}
                </p>
              </div>
            )}

            {(prefs.language === 'both' || prefs.language === 'en') && verse.english && (
              <div>
                <p className="text-xs font-medium text-[var(--text-muted)] mb-2">
                  {t.reader.englishMeaningHeader}
                </p>
                <p className={`${sizeClass.body} leading-relaxed text-[var(--text-primary)]`}>
                  {verse.english}
                </p>
              </div>
            )}

            {/* Share Shlok Card on WhatsApp & Copy Shlok */}
            <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setShareCardOpen(true)}
                className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 text-[#25D366] shrink-0" />
                <span>{t.reader.shareWhatsApp}</span>
              </button>

              <button
                type="button"
                onClick={() => void handleCopyShlok()}
                className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedToast ? (
                  <>
                    <Check className="w-4 h-4 text-[var(--accent-indigo)] shrink-0" />
                    <span className="text-[var(--accent-indigo)]">{t.reader.copiedShlok}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                    <span>{t.reader.copyShlok}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {wordPairs.length > 0 && (
            <div className="max-w-2xl mx-auto pt-4 border-t border-[var(--border-hairline)]">
              <button
                type="button"
                onClick={() => setShowWords(v => !v)}
                className="flex items-center justify-between w-full text-left py-1.5 min-h-[44px] cursor-pointer"
              >
                <span className="text-sm font-medium text-[var(--text-primary)]">
                  {t.reader.wordGlossary(wordPairs.length)}
                </span>
                <span className="text-xs font-medium text-[var(--accent-primary)] whitespace-nowrap">
                  {showWords ? t.reader.hideGlossary : t.reader.showGlossary}
                </span>
              </button>

              {showWords && (
                <dl className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
                  {wordPairs.map((pair, idx) => {
                    const [term, ...rest] = pair.split('—');
                    const meaning = rest.join('—').trim();
                    return (
                      <div
                        key={idx}
                        className="pb-2 border-b border-[var(--border-hairline)]/70"
                      >
                        <dt className="font-medium text-[var(--text-primary)]">{term.trim()}</dt>
                        {meaning && (
                          <dd className="text-xs text-[var(--text-muted)] mt-0.5 leading-relaxed">
                            {meaning}
                          </dd>
                        )}
                      </div>
                    );
                  })}
                </dl>
              )}
            </div>
          )}

          <div className="max-w-2xl mx-auto pt-4 border-t border-[var(--border-hairline)]">
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="verse-reflection-note"
                className="text-sm font-medium text-[var(--text-primary)]"
              >
                {t.reader.reflectionNote}
              </label>
              {noteToastState !== 'idle' && (
                <span
                  role="status"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-indigo)]"
                >
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {noteToastState === 'saved' ? t.reader.savedLocally : t.reader.noteCleared}
                  </span>
                </span>
              )}
            </div>
            <textarea
              id="verse-reflection-note"
              rows={3}
              maxLength={3000}
              value={noteDraft}
              onChange={e => {
                setNoteDraft(e.target.value);
                if (noteToastState !== 'idle') setNoteToastState('idle');
              }}
              placeholder={t.reader.notePlaceholder}
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
            <div className="mt-2.5 flex items-center justify-between gap-3">
              <span className="text-xs text-[var(--text-muted)]">{t.reader.storedPrivately}</span>
              <button
                type="button"
                onClick={handleSaveNote}
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer whitespace-nowrap"
              >
                {noteToastState === 'saved' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[var(--accent-indigo)] shrink-0" />
                    <span className="text-[var(--accent-indigo)]">{t.reader.savedLocally}</span>
                  </>
                ) : (
                  <span>{t.reader.saveNote}</span>
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] shrink-0 px-4 sm:px-7 pt-2.5 pb-[max(0.875rem,env(safe-area-inset-bottom,0px))] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoMarkRead}
                onChange={handleToggleAutoMarkRead}
                className="w-3.5 h-3.5 rounded accent-[var(--accent-primary)] cursor-pointer"
              />
              <span>{t.reader.autoMarkOnNext}</span>
            </label>
            <span className="sm:hidden opacity-80">{t.reader.swipeHint}</span>
          </div>

          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            <button
              type="button"
              onClick={onPrev}
              disabled={!hasPrev}
              aria-label={t.reader.previous}
              className="justify-self-start min-h-[44px] min-w-[44px] inline-flex items-center justify-center sm:justify-start gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-lg text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">{t.reader.previous}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleRead(verse.id)}
              className={`justify-self-center min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isRead
                  ? 'bg-[var(--accent-indigo)] text-white'
                  : 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]'
              }`}
            >
              <Check className="w-4 h-4 shrink-0" />
              <span>{isRead ? t.reader.completed : t.reader.markAsRead}</span>
            </button>

            <button
              type="button"
              onClick={handleAdvanceNext}
              disabled={!hasNext}
              aria-label={t.reader.next}
              className="justify-self-end min-h-[44px] min-w-[44px] inline-flex items-center justify-center sm:justify-end gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-lg text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
            >
              <span className="hidden sm:inline">{t.reader.next}</span>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </div>

      <ShlokShareCardModal
        open={shareCardOpen}
        onClose={() => setShareCardOpen(false)}
        verse={verse}
        chapter={chapter}
        prefs={prefs}
        shareText={shareText}
        whatsappHref={whatsappHref}
      />
    </div>
  );
};
