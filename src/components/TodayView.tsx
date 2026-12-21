import React, {useEffect, useRef, useState} from 'react';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  History,
  Languages,
  ListMusic,
  LockOpen,
  Pause,
  Play,
  SlidersHorizontal,
} from 'lucide-react';
import {getStrings} from '../data/uiStrings';
import type {
  GitaChapter,
  GitaVerse,
  ReadingPreferences,
  StreakData,
  UiLocale,
} from '../types/gita';
import type {HumanAudioState} from '../hooks/useHumanAudio';

const HERO_ART_PATH = '/src/assets/images/manuscript_hero_banner_1797760382929.jpg';

interface TodayViewProps {
  verses: GitaVerse[];
  chaptersByNum: Map<number, GitaChapter>;
  journeyDay: number;
  unlockedCount: number;
  todayBatchRange: {start: number; end: number};
  countdownLabel: string;
  browseAllEnabled: boolean;
  onSetBrowseAll: (enabled: boolean) => void;
  onUnlockNextPreview: () => void;
  readSet: Set<string>;
  bookmarkSet: Set<string>;
  streak: StreakData;
  prefs: ReadingPreferences;
  onToggleUiLocale: (locale: UiLocale) => void;
  onOpenVerse: (verse: GitaVerse) => void;
  onToggleRead: (verseId: string) => void;
  onToggleBookmark: (verseId: string) => void;
  audioState: HumanAudioState;
  onPlayVerse: (verse: GitaVerse) => void;
  onPlayQueue: (verses: GitaVerse[], label?: string) => void;
  lastOpenedVerse: GitaVerse | null;
  onOpenPreferences: () => void;
  onGoToAskGita: () => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  verses,
  chaptersByNum,
  journeyDay,
  unlockedCount,
  todayBatchRange,
  countdownLabel,
  browseAllEnabled,
  onSetBrowseAll,
  onUnlockNextPreview,
  readSet,
  bookmarkSet,
  streak,
  prefs,
  onToggleUiLocale,
  onOpenVerse,
  onToggleRead,
  onToggleBookmark,
  audioState,
  onPlayVerse,
  onPlayQueue,
  lastOpenedVerse,
  onOpenPreferences,
  onGoToAskGita,
}) => {
  const [heroError, setHeroError] = useState(false);
  const t = getStrings(prefs.uiLocale);
  const isHiUi = prefs.uiLocale === 'hi';

  const totalCount = verses.length || 701;
  const maxPossibleDay = Math.max(1, Math.ceil(totalCount / 10));
  const maxUnlockedDay = Math.min(Math.max(1, journeyDay), maxPossibleDay);

  const [viewingDay, setViewingDay] = useState<number>(maxUnlockedDay);
  const prevMaxUnlockedDayRef = useRef<number>(maxUnlockedDay);

  useEffect(() => {
    if (maxUnlockedDay !== prevMaxUnlockedDayRef.current) {
      prevMaxUnlockedDayRef.current = maxUnlockedDay;
      setViewingDay(maxUnlockedDay);
    }
  }, [maxUnlockedDay]);

  const activeDay = Math.min(Math.max(1, viewingDay), maxUnlockedDay);
  const isViewingLatest = activeDay === maxUnlockedDay;

  const getBatchRangeForDay = (day: number) => {
    const end = Math.min(totalCount, day * 10);
    const start = Math.max(1, end - 9);
    return {start, end};
  };

  const activeBatchRange = isViewingLatest
    ? todayBatchRange
    : getBatchRangeForDay(activeDay);

  const todaysVerses = verses.slice(todayBatchRange.start - 1, todayBatchRange.end);
  const activeVerses = isViewingLatest
    ? todaysVerses
    : verses.slice(activeBatchRange.start - 1, activeBatchRange.end);

  const completedToday = todaysVerses.filter(v => readSet.has(v.id)).length;
  const totalCompleted = readSet.size;
  const overallPercent = Math.round((totalCompleted / totalCount) * 100);
  const canUnlockMore = unlockedCount < totalCount;

  const leadVerse =
    activeVerses.find(v => !readSet.has(v.id)) || activeVerses[0] || verses[0];
  const leadChapter = leadVerse ? chaptersByNum.get(leadVerse.chapter) : undefined;

  return (
    <div className="space-y-10">
      {/* Editorial Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium tracking-wide leading-relaxed text-[var(--text-muted)] tabular-nums">
              {t.today
                .dayMeta(journeyDay, todayBatchRange.start, todayBatchRange.end, countdownLabel)
                .split(' · ')
                .map((part, idx, arr) => (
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
              } text-4xl sm:text-5xl font-semibold tracking-tight text-[var(--text-primary)] leading-[1.15]`}
            >
              {t.today.heroTitle}
            </h1>
            <p className="text-[15px] sm:text-base leading-relaxed text-[var(--text-secondary)] max-w-xl">
              {t.today.heroSubtitle}
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
              {leadVerse && (
                <button
                  type="button"
                  onClick={() => onOpenVerse(leadVerse)}
                  className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-medium text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>
                    {completedToday > 0 && completedToday < todaysVerses.length
                      ? t.today.continueShlok(leadVerse.id)
                      : t.today.beginShlok(leadVerse.id)}
                  </span>
                  <ChevronRight className="w-4 h-4 shrink-0" />
                </button>
              )}
              <button
                type="button"
                onClick={onGoToAskGita}
                className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{t.today.askLifeQuestion}</span>
              </button>
            </div>

            {lastOpenedVerse && lastOpenedVerse.id !== leadVerse?.id && (
              <button
                type="button"
                onClick={() => onOpenVerse(lastOpenedVerse)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer py-1"
              >
                <History className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                <span className="tabular-nums">
                  {t.today.resumeLastShlok(lastOpenedVerse.id, lastOpenedVerse.chapter)}
                </span>
                <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-75" />
              </button>
            )}
          </div>
        </div>

        {/* Archival Manuscript Artwork */}
        <div className="lg:col-span-5">
          <div className="relative h-56 sm:h-64 lg:h-full min-h-[220px] rounded-2xl overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            {!heroError ? (
              <img
                src={HERO_ART_PATH}
                alt="Minimalist archival parchment illustration of a blooming lotus beside a classical temple gateway at dawn"
                referrerPolicy="no-referrer"
                onError={() => setHeroError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[var(--bg-surface)] to-[var(--accent-soft)]">
                <span className="font-devanagari text-4xl text-[var(--accent-primary)]">ॐ</span>
                <p className="font-display text-lg text-[var(--text-secondary)] mt-2">
                  {t.brand}
                </p>
              </div>
            )}
            {leadVerse && leadChapter && (
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/40 to-transparent p-4 text-white">
                <p className="text-xs opacity-90 tabular-nums">
                  {t.today.upNext(
                    leadVerse.chapter,
                    isHiUi ? leadChapter.name : leadChapter.name_translation,
                  )}
                </p>
                <p className="font-devanagari text-sm mt-0.5 line-clamp-1">
                  {leadVerse.sanskrit.split('\n')[0]}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Full-Width Journey Summary & Mode Toolbar */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 py-5 border-y border-[var(--border-hairline)]">
        <div>
          <p className="text-xs text-[var(--text-muted)]">{t.today.todaysProgress}</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--text-primary)] tabular-nums">
            {completedToday} / {todaysVerses.length}
          </p>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">{t.today.shloksReadToday}</p>
        </div>

        <div>
          <p className="text-xs text-[var(--text-muted)]">{t.today.readingStreak}</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--text-primary)] tabular-nums inline-flex items-center gap-1.5">
            <Flame className="w-5 h-5 text-[var(--accent-primary)]" />
            <span>{streak.currentStreak}d</span>
          </p>
          <p className="text-xs text-[var(--text-muted)] mt-0.5 tabular-nums">
            {t.today.bestStreak(streak.longestStreak)}
          </p>
        </div>

        <div>
          <p className="text-xs text-[var(--text-muted)]">{t.today.gitaCompletion}</p>
          <p className="mt-1 text-2xl font-semibold text-[var(--text-primary)] tabular-nums">
            {totalCompleted} / {totalCount}
          </p>
          <div className="mt-1.5 h-1.5 w-full max-w-[140px] rounded-full bg-[var(--bg-subtle)] overflow-hidden">
            <div
              className="h-full bg-[var(--accent-primary)] transition-all"
              style={{width: `${Math.max(2, overallPercent)}%`}}
            />
          </div>
        </div>

        <div className="flex flex-col justify-between min-w-0">
          <p className="text-xs text-[var(--text-muted)]">{t.today.unlockAccessMode}</p>
          <div className="mt-1.5 grid grid-cols-2 sm:inline-flex items-center p-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] w-full sm:w-fit max-w-full">
            <button
              type="button"
              onClick={() => onSetBrowseAll(false)}
              className={`min-w-0 px-2 sm:px-2.5 py-1.5 sm:py-1 rounded-md text-[11px] sm:text-xs font-medium truncate transition-colors cursor-pointer ${
                !browseAllEnabled
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.today.modeTenPerDay}
            </button>
            <button
              type="button"
              onClick={() => onSetBrowseAll(true)}
              className={`min-w-0 px-2 sm:px-2.5 py-1.5 sm:py-1 rounded-md text-[11px] sm:text-xs font-medium truncate transition-colors cursor-pointer ${
                browseAllEnabled
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.today.modeBrowseAll}
            </button>
          </div>
        </div>
      </section>

      {/* Today's 10 Unlocked Shloks Deck */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
          <div>
            <h2
              className={`${
                isHiUi ? 'font-devanagari' : 'font-display'
              } text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]`}
            >
              {isViewingLatest ? t.today.deckTitle : t.today.pastDayDeckTitle(activeDay)}
            </h2>
            <p className="text-sm text-[var(--text-muted)] mt-1 tabular-nums">
              {t.today.deckSubtitle(activeDay, activeBatchRange.start, activeBatchRange.end)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Continuous Play All Chanting Button for Active Batch */}
            {activeVerses.length > 0 && (() => {
              const batchQueueLabel = t.today.queueLabel(activeDay);
              const isBatchQueueActive =
                audioState.queueActive && audioState.queueLabel === batchQueueLabel;
              const isBatchPlaying = isBatchQueueActive && audioState.isPlaying;
              return (
                <button
                  type="button"
                  onClick={() => onPlayQueue(activeVerses, batchQueueLabel)}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                    isBatchQueueActive
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                      : 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]'
                  }`}
                >
                  {isBatchPlaying ? (
                    <Pause className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <ListMusic
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isBatchQueueActive ? '' : 'text-[var(--accent-primary)]'
                      }`}
                    />
                  )}
                  <span>
                    {isBatchQueueActive
                      ? t.today.pauseAllBatch(audioState.queueIndex + 1, audioState.queueTotal)
                      : t.today.playAllBatch(activeVerses.length)}
                  </span>
                </button>
              );
            })()}

            {/* Quick 1-Tap Hindi / English Interface Switch */}
            <button
              type="button"
              onClick={() => onToggleUiLocale(isHiUi ? 'en' : 'hi')}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Languages className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>{isHiUi ? 'Switch to English' : 'हिन्दी में देखें'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenPreferences}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{t.today.themeAndText}</span>
            </button>

            {canUnlockMore && (
              <button
                type="button"
                onClick={onUnlockNextPreview}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <LockOpen className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>{t.today.unlockNextEarly}</span>
              </button>
            )}
          </div>
        </div>

        {/* Unlocked Day Batch Navigator (visible once Day 2+ is unlocked) */}
        {maxUnlockedDay > 1 && (
          <nav
            aria-label={t.today.viewingDayLabel}
            className="mb-5 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2.5"
          >
            <div className="flex items-center gap-2 flex-1 sm:flex-initial min-w-0">
              <button
                type="button"
                onClick={() => setViewingDay(Math.max(1, activeDay - 1))}
                disabled={activeDay <= 1}
                className="min-h-[40px] inline-flex items-center justify-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 sm:px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ChevronLeft className="w-4 h-4 shrink-0" />
                <span>{t.today.prevBatch}</span>
              </button>

              <label htmlFor="unlocked-day-select" className="sr-only">
                {t.today.viewingDayLabel}
              </label>
              <select
                id="unlocked-day-select"
                value={activeDay}
                onChange={e => setViewingDay(Number(e.target.value))}
                className="min-h-[40px] flex-1 sm:flex-initial min-w-[165px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] tabular-nums focus:border-[var(--accent-primary)] focus:outline-none cursor-pointer"
              >
                {Array.from({length: maxUnlockedDay}, (_, i) => i + 1).map(dayNum => {
                  const range = getBatchRangeForDay(dayNum);
                  const batchVerses = verses.slice(range.start - 1, range.end);
                  const dayReadCount = batchVerses.filter(v => readSet.has(v.id)).length;
                  return (
                    <option key={dayNum} value={dayNum}>
                      {t.today.dayOptionWithProgress(
                        dayNum,
                        range.start,
                        range.end,
                        dayReadCount,
                        batchVerses.length,
                      )}
                    </option>
                  );
                })}
              </select>

              <button
                type="button"
                onClick={() => setViewingDay(Math.min(maxUnlockedDay, activeDay + 1))}
                disabled={activeDay >= maxUnlockedDay}
                className="min-h-[40px] inline-flex items-center justify-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 sm:px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{t.today.nextBatch}</span>
                <ChevronRight className="w-4 h-4 shrink-0" />
              </button>
            </div>

            {!isViewingLatest && (
              <button
                type="button"
                onClick={() => setViewingDay(maxUnlockedDay)}
                className="min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-soft)] transition-colors cursor-pointer whitespace-nowrap"
              >
                {t.today.jumpToLatest(maxUnlockedDay)}
              </button>
            )}
          </nav>
        )}

        <div className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
          {activeVerses.map(verse => {
            const chapter = chaptersByNum.get(verse.chapter);
            const isRead = readSet.has(verse.id);
            const isBookmarked = bookmarkSet.has(verse.id);
            const isPlayingThis =
              audioState.activeVerseId === verse.id && audioState.isPlaying;
            const chTitle = chapter
              ? isHiUi
                ? chapter.name
                : chapter.name_translation
              : '';

            return (
              <article
                key={verse.id}
                className="py-5 sm:py-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4 hover:bg-[var(--bg-surface)]/55 transition-colors px-1.5 sm:px-3 rounded-xl"
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onToggleRead(verse.id)}
                    aria-label={
                      isRead ? `Mark verse ${verse.id} unread` : `Mark verse ${verse.id} read`
                    }
                    className={`mt-0.5 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border transition-colors cursor-pointer shrink-0 ${
                      isRead
                        ? 'bg-[var(--accent-indigo)] border-[var(--accent-indigo)] text-white'
                        : 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-transparent hover:border-[var(--accent-primary)]'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenVerse(verse)}
                    className="text-left min-w-0 flex-1 cursor-pointer group"
                  >
                    <p className="text-xs text-[var(--text-muted)] tabular-nums">
                      {t.today.shlokRowMeta(
                        verse.index,
                        verse.chapter,
                        verse.verse,
                        chTitle,
                        isRead,
                      )}
                    </p>
                    <p className="font-devanagari text-base sm:text-lg font-medium text-[var(--text-primary)] mt-1.5 group-hover:text-[var(--accent-primary)] transition-colors line-clamp-2">
                      {verse.sanskrit.replace(/\n+/g, ' ')}
                    </p>
                    {(prefs.language === 'both' || prefs.language === 'hi') && verse.hindi && (
                      <p className="font-devanagari text-sm text-[var(--text-secondary)] mt-1.5 line-clamp-2 max-w-2xl">
                        {verse.hindi}
                      </p>
                    )}
                    {(prefs.language === 'both' || prefs.language === 'en') && verse.english && (
                      <p className="text-sm text-[var(--text-muted)] mt-1.5 line-clamp-2 leading-relaxed max-w-2xl">
                        {verse.english}
                      </p>
                    )}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 sm:pt-1 pl-[54px] sm:pl-0 shrink-0">
                  <button
                    type="button"
                    onClick={() => onPlayVerse(verse)}
                    aria-label={
                      isPlayingThis
                        ? `Pause recitation for verse ${verse.id}`
                        : `Play human chanting for verse ${verse.id}`
                    }
                    className={`min-h-[42px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      isPlayingThis
                        ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {isPlayingThis ? (
                      <Pause className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    <span>{isPlayingThis ? t.today.playing : t.today.listen}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleBookmark(verse.id)}
                    aria-label={
                      isBookmarked
                        ? `Remove bookmark for verse ${verse.id}`
                        : `Bookmark verse ${verse.id}`
                    }
                    className={`min-h-[42px] min-w-[42px] flex items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                      isBookmarked
                        ? 'border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Bookmark
                      className="w-4 h-4"
                      fill={isBookmarked ? 'currentColor' : 'none'}
                    />
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {maxUnlockedDay > 1 && (
          <div className="mt-5 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setViewingDay(Math.max(1, activeDay - 1))}
              disabled={activeDay <= 1}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 shrink-0" />
              <span>{t.today.prevBatch}</span>
            </button>

            <span className="text-xs text-[var(--text-muted)] tabular-nums">
              {t.today.dayOption(activeDay, activeBatchRange.start, activeBatchRange.end)}
            </span>

            <button
              type="button"
              onClick={() => setViewingDay(Math.min(maxUnlockedDay, activeDay + 1))}
              disabled={activeDay >= maxUnlockedDay}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <span>{t.today.nextBatch}</span>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        )}

        {canUnlockMore && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] px-5 py-4">
            <div className="flex items-center gap-3">
              <Clock className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              <p className="text-sm text-[var(--text-secondary)]">
                {t.today.midnightNotice(countdownLabel)}
              </p>
            </div>
            <button
              type="button"
              onClick={onUnlockNextPreview}
              className="text-xs font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer whitespace-nowrap min-h-[36px] px-2"
            >
              {t.today.advanceDay(journeyDay + 1)}
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
