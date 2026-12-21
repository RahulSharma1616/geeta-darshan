import React, {useMemo, useState} from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  Lock,
  LockOpen,
  Pause,
  Play,
  Search,
  X,
} from 'lucide-react';
import {getStrings} from '../data/uiStrings';
import type {GitaChapter, GitaVerse, ReadingPreferences} from '../types/gita';
import type {HumanAudioState} from '../hooks/useHumanAudio';

interface ChaptersViewProps {
  chapters: GitaChapter[];
  verses: GitaVerse[];
  unlockedCount: number;
  browseAllEnabled: boolean;
  onSetBrowseAll: (enabled: boolean) => void;
  isVerseUnlocked: (verseIndex: number) => boolean;
  readSet: Set<string>;
  bookmarkSet: Set<string>;
  prefs: ReadingPreferences;
  onOpenVerse: (verse: GitaVerse) => void;
  onToggleBookmark: (verseId: string) => void;
  audioState: HumanAudioState;
  onPlayVerse: (verse: GitaVerse) => void;
}

const SUGGESTED_KEYWORDS_EN = ['karma', 'peace', 'fear', 'anger', 'duty', 'mind', '2.47'];
const SUGGESTED_KEYWORDS_HI = ['कर्म', 'शान्ति', 'क्रोध', 'मन', 'योग', 'भय', '2.47'];

export const ChaptersView: React.FC<ChaptersViewProps> = ({
  chapters,
  verses,
  unlockedCount,
  browseAllEnabled,
  onSetBrowseAll,
  isVerseUnlocked,
  readSet,
  bookmarkSet,
  prefs,
  onOpenVerse,
  onToggleBookmark,
  audioState,
  onPlayVerse,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChapterNum, setSelectedChapterNum] = useState<number | null>(null);
  const t = getStrings(prefs.uiLocale);
  const isHiUi = prefs.uiLocale === 'hi';

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (!trimmedQuery) return [];
    const normalizedRef = trimmedQuery.replace(/^bg\s+/i, '').replace(':', '.');
    return verses
      .filter(v => {
        if (v.id === normalizedRef) return true;
        return (
          v.english.toLowerCase().includes(trimmedQuery) ||
          v.hindi.toLowerCase().includes(trimmedQuery) ||
          v.sanskrit.toLowerCase().includes(trimmedQuery) ||
          v.transliteration.toLowerCase().includes(trimmedQuery) ||
          v.word_meanings.toLowerCase().includes(trimmedQuery)
        );
      })
      .slice(0, 60);
  }, [trimmedQuery, verses]);

  const selectedChapter = useMemo(
    () => chapters.find(c => c.chapter_number === selectedChapterNum) || null,
    [chapters, selectedChapterNum],
  );

  const chapterVerses = useMemo(() => {
    if (!selectedChapterNum) return [];
    return verses.filter(v => v.chapter === selectedChapterNum);
  }, [verses, selectedChapterNum]);

  const chapterStats = useMemo(() => {
    const map = new Map<number, {read: number; unlocked: number; total: number}>();
    for (const v of verses) {
      const entry = map.get(v.chapter) || {read: 0, unlocked: 0, total: 0};
      entry.total += 1;
      if (readSet.has(v.id)) entry.read += 1;
      if (isVerseUnlocked(v.index)) entry.unlocked += 1;
      map.set(v.chapter, entry);
    }
    return map;
  }, [verses, readSet, isVerseUnlocked]);

  const suggestedWords = isHiUi ? SUGGESTED_KEYWORDS_HI : SUGGESTED_KEYWORDS_EN;

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
              {t.chapters.kicker(verses.length)}
            </p>
            <h1
              className={`${
                isHiUi ? 'font-devanagari' : 'font-display'
              } text-3xl sm:text-4xl font-semibold text-[var(--text-primary)] mt-1`}
            >
              {t.chapters.title}
            </h1>
          </div>

          <div className="grid grid-cols-2 sm:inline-flex items-center p-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] w-full sm:w-auto max-w-full">
            <button
              type="button"
              onClick={() => onSetBrowseAll(false)}
              className={`min-w-0 px-3 py-1.5 rounded-md text-xs font-medium truncate transition-colors cursor-pointer ${
                !browseAllEnabled
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.chapters.tenPerDayOpen(unlockedCount)}
            </button>
            <button
              type="button"
              onClick={() => onSetBrowseAll(true)}
              className={`min-w-0 px-3 py-1.5 rounded-md text-xs font-medium truncate transition-colors cursor-pointer ${
                browseAllEnabled
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.chapters.browseAll}
            </button>
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            inputMode="search"
            enterKeyHint="search"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder={t.chapters.searchPlaceholder}
            aria-label={t.chapters.searchPlaceholder}
            className="w-full min-h-[48px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] pl-11 pr-11 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {!trimmedQuery && !selectedChapter && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
            <span>{t.chapters.trySearching}</span>
            {suggestedWords.map(word => (
              <button
                key={word}
                type="button"
                onClick={() => setSearchQuery(word)}
                className="px-2.5 py-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:border-[var(--accent-primary)]/40 transition-colors cursor-pointer"
              >
                {word}
              </button>
            ))}
          </div>
        )}
      </section>

      {trimmedQuery ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
            <p className="text-sm text-[var(--text-secondary)] tabular-nums">
              {searchResults.length === 0
                ? t.chapters.noMatches(searchQuery)
                : t.chapters.showingMatches(searchResults.length, searchResults.length === 60)}
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer whitespace-nowrap"
            >
              {t.chapters.backToChapters}
            </button>
          </div>

          {searchResults.length === 0 ? (
            <div className="py-12 text-center rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6">
              <p className="font-display text-2xl text-[var(--text-primary)]">
                {t.chapters.noMatchesTitle}
              </p>
              <p className="text-sm text-[var(--text-muted)] mt-2">
                {t.chapters.noMatchesHint}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)]">
              {searchResults.map(verse => {
                const unlocked = isVerseUnlocked(verse.index);
                const isBookmarked = bookmarkSet.has(verse.id);
                return (
                  <div
                    key={verse.id}
                    className="py-4 flex items-start justify-between gap-4"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (!unlocked) onSetBrowseAll(true);
                        onOpenVerse(verse);
                      }}
                      className="text-left flex-1 min-w-0 cursor-pointer group"
                    >
                      <p className="text-xs text-[var(--text-muted)] tabular-nums">
                        {t.chapters.verseLabel(verse.chapter, verse.verse)}
                        {!unlocked ? ` · ${t.chapters.lockedTapHint}` : ''}
                      </p>
                      <p className="font-devanagari text-base font-medium text-[var(--text-primary)] mt-1 group-hover:text-[var(--accent-primary)] transition-colors line-clamp-1">
                        {verse.sanskrit.replace(/\n+/g, ' ')}
                      </p>
                      {(prefs.language === 'both' || prefs.language === 'hi') && (
                        <p className="font-devanagari text-sm text-[var(--text-secondary)] mt-1 line-clamp-2">
                          {verse.hindi}
                        </p>
                      )}
                      {(prefs.language === 'both' || prefs.language === 'en') && (
                        <p className="text-sm text-[var(--text-muted)] mt-1 line-clamp-2 leading-relaxed">
                          {verse.english}
                        </p>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(verse.id)}
                      aria-label={`Bookmark verse ${verse.id}`}
                      className={`min-h-[42px] min-w-[42px] flex items-center justify-center rounded-lg border shrink-0 cursor-pointer ${
                        isBookmarked
                          ? 'border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                          : 'border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Bookmark
                        className="w-4 h-4"
                        fill={isBookmarked ? 'currentColor' : 'none'}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : selectedChapter ? (
        <section className="space-y-6">
          <button
            type="button"
            onClick={() => setSelectedChapterNum(null)}
            className="min-h-[40px] inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--accent-primary)] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.chapters.allChapters}</span>
          </button>

          <div className="pb-6 border-b border-[var(--border-hairline)] space-y-3">
            <p className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
              {t.chapters.chapterMeta(
                selectedChapter.chapter_number,
                selectedChapter.verses_count,
                chapterStats.get(selectedChapter.chapter_number)?.read || 0,
              )}
            </p>
            <h2
              className={`${
                isHiUi ? 'font-devanagari' : 'font-display'
              } text-3xl sm:text-4xl font-semibold text-[var(--text-primary)]`}
            >
              {isHiUi ? selectedChapter.name : selectedChapter.name_translation}
            </h2>
            <p className="font-devanagari text-base text-[var(--accent-primary)]">
              {isHiUi
                ? `${selectedChapter.name_transliterated} · ${selectedChapter.name_translation}`
                : `${selectedChapter.name} · ${selectedChapter.name_transliterated}`}
            </p>
            {(prefs.language === 'both' || prefs.language === 'hi' || isHiUi) &&
              selectedChapter.chapter_summary_hindi && (
                <p className="font-devanagari text-sm sm:text-[15px] leading-relaxed text-[var(--text-secondary)] max-w-3xl pt-1">
                  {selectedChapter.chapter_summary_hindi}
                </p>
              )}
            {(prefs.language === 'both' || prefs.language === 'en') && (
              <p className="text-sm leading-relaxed text-[var(--text-muted)] max-w-3xl">
                {selectedChapter.chapter_summary}
              </p>
            )}
          </div>

          <div className="divide-y divide-[var(--border-hairline)]">
            {chapterVerses.map(verse => {
              const unlocked = isVerseUnlocked(verse.index);
              const isRead = readSet.has(verse.id);
              const isBookmarked = bookmarkSet.has(verse.id);
              const isPlaying = audioState.activeVerseId === verse.id && audioState.isPlaying;

              if (!unlocked) {
                return (
                  <div
                    key={verse.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 opacity-75"
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-[var(--text-muted)] tabular-nums">
                        {t.chapters.verseLabel(verse.chapter, verse.verse)} ·{' '}
                        {t.chapters.unlocksOnDay(Math.ceil(verse.index / 10))}
                      </p>
                      <p className="text-sm text-[var(--text-muted)] mt-0.5">
                        {t.chapters.scheduledDaily}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSetBrowseAll(true)}
                      className="self-start sm:self-auto min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-primary)] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>{t.chapters.browseAll}</span>
                    </button>
                  </div>
                );
              }

              return (
                <div
                  key={verse.id}
                  className="py-4 sm:py-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                >
                  <button
                    type="button"
                    onClick={() => onOpenVerse(verse)}
                    className="text-left flex-1 min-w-0 cursor-pointer group"
                  >
                    <p className="text-xs text-[var(--text-muted)] tabular-nums flex items-center gap-1.5">
                      <span>{t.chapters.verseLabel(verse.chapter, verse.verse)}</span>
                      {isRead && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-[var(--accent-indigo)] font-medium">
                            <Check className="w-3 h-3" /> {t.chapters.readTag}
                          </span>
                        </>
                      )}
                    </p>
                    <p className="font-devanagari text-base font-medium text-[var(--text-primary)] mt-1 group-hover:text-[var(--accent-primary)] transition-colors">
                      {verse.sanskrit.replace(/\n+/g, ' ')}
                    </p>
                    {(prefs.language === 'both' || prefs.language === 'hi') && (
                      <p className="font-devanagari text-sm text-[var(--text-secondary)] mt-1.5 line-clamp-2 max-w-2xl">
                        {verse.hindi}
                      </p>
                    )}
                    {(prefs.language === 'both' || prefs.language === 'en') && (
                      <p className="text-sm text-[var(--text-muted)] mt-1 line-clamp-2 leading-relaxed max-w-2xl">
                        {verse.english}
                      </p>
                    )}
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onPlayVerse(verse)}
                      aria-label={`Play recitation for verse ${verse.id}`}
                      className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap cursor-pointer ${
                        isPlaying
                          ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      }`}
                    >
                      {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{isPlaying ? t.today.playing : t.today.listen}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(verse.id)}
                      aria-label={`Bookmark verse ${verse.id}`}
                      className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border cursor-pointer ${
                        isBookmarked
                          ? 'border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                          : 'border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Bookmark
                        className="w-4 h-4"
                        fill={isBookmarked ? 'currentColor' : 'none'}
                      />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {chapters.map(ch => {
            const stat = chapterStats.get(ch.chapter_number) || {
              read: 0,
              unlocked: 0,
              total: ch.verses_count,
            };
            const pct = stat.total > 0 ? Math.round((stat.read / stat.total) * 100) : 0;
            const isFullyLocked = !browseAllEnabled && stat.unlocked === 0;

            return (
              <button
                key={ch.chapter_number}
                type="button"
                onClick={() => setSelectedChapterNum(ch.chapter_number)}
                className="text-left rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 hover:border-[var(--border-strong)] transition-colors cursor-pointer flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)] tabular-nums">
                    <span>
                      {t.chapters.chapterCardHeader(
                        String(ch.chapter_number).padStart(2, '0'),
                        ch.verses_count,
                      )}
                    </span>
                    {isFullyLocked ? (
                      <Lock className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                    ) : (
                      <LockOpen className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    )}
                  </div>
                  <h3
                    className={`${
                      isHiUi ? 'font-devanagari text-xl' : 'font-display text-2xl'
                    } font-semibold text-[var(--text-primary)] mt-2`}
                  >
                    {isHiUi ? ch.name : ch.name_translation}
                  </h3>
                  <p className="font-devanagari text-sm text-[var(--accent-primary)] mt-0.5">
                    {isHiUi ? ch.name_translation : ch.name}
                  </p>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)] mt-2.5 line-clamp-2">
                    {(isHiUi || prefs.language === 'hi') && ch.chapter_summary_hindi
                      ? ch.chapter_summary_hindi
                      : ch.chapter_summary}
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs text-[var(--text-muted)] tabular-nums mb-1.5">
                    <span>{t.chapters.readOfTotal(stat.read, stat.total)}</span>
                    <span>
                      {browseAllEnabled
                        ? `${pct}%`
                        : t.chapters.unlockedOfTotal(stat.unlocked, stat.total)}
                    </span>
                  </div>
                  <div className="h-1 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                    <div
                      className="h-full bg-[var(--accent-primary)]"
                      style={{width: `${pct}%`}}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </section>
      )}
    </div>
  );
};
