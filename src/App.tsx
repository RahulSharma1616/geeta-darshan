/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  BookOpen,
  Bookmark,
  Compass,
  Loader2,
  MessageSquareQuote,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import {AskGitaView} from './components/AskGitaView';
import {ChaptersView} from './components/ChaptersView';
import {ExploreView} from './components/ExploreView';
import {FeedbackModal} from './components/FeedbackModal';
import {OfflineIndicator, PWAInstallBanner} from './components/PWAControls';
import {PreferencesDrawer} from './components/PreferencesDrawer';
import {SavedView} from './components/SavedView';
import {ShlokReaderModal} from './components/ShlokReaderModal';
import {SourcesModal} from './components/SourcesModal';
import {TodayView} from './components/TodayView';
import {getStrings} from './data/uiStrings';
import {useGitaStore} from './hooks/useGitaStore';
import {useHumanAudio} from './hooks/useHumanAudio';
import type {AppTab, GitaChapter, GitaDataset, GitaVerse, UiLocale} from './types/gita';

const VALID_TABS: ReadonlySet<AppTab> = new Set(['today', 'chapters', 'ask', 'explore', 'saved']);

function readInitialTab(): AppTab {
  if (typeof window === 'undefined') return 'today';
  const param = new URLSearchParams(window.location.search).get('tab') as AppTab | null;
  return param && VALID_TABS.has(param) ? param : 'today';
}

function readInitialVerseParam(): string | null {
  if (typeof window === 'undefined') return null;
  const param = new URLSearchParams(window.location.search).get('verse');
  return param && /^\d{1,2}\.\d{1,3}$/.test(param) ? param : null;
}

export default function App() {
  const [dataset, setDataset] = useState<GitaDataset | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AppTab>(readInitialTab);
  const [selectedVerseId, setSelectedVerseId] = useState<string | null>(readInitialVerseParam);
  const [lastOpenedVerseId, setLastOpenedVerseId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      return window.localStorage.getItem('geeta-darshan:last-verse-id');
    } catch {
      return null;
    }
  });
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/data/gita.json')
      .then(res => {
        if (!res.ok) throw new Error('Unable to load Bhagavad Geeta archive.');
        return res.json() as Promise<GitaDataset>;
      })
      .then(data => {
        if (active) setDataset(data);
      })
      .catch(err => {
        if (active) {
          setLoadError(
            err instanceof Error ? err.message : 'Could not load scripture data.',
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const chapters = dataset?.chapters || [];
  const verses = dataset?.verses || [];

  const chaptersByNum = useMemo(() => {
    const map = new Map<number, GitaChapter>();
    for (const c of chapters) map.set(c.chapter_number, c);
    return map;
  }, [chapters]);

  const versesById = useMemo(() => {
    const map = new Map<string, GitaVerse>();
    for (const v of verses) map.set(v.id, v);
    return map;
  }, [verses]);

  const {
    store,
    journeyDay,
    unlockedCount,
    todayBatchRange,
    countdownLabel,
    isVerseUnlocked,
    readSet,
    bookmarkSet,
    toggleBrowseAll,
    setBrowseAll,
    unlockNextBatchPreview,
    toggleReadVerse,
    toggleBookmark,
    saveNote,
    addQaEntry,
    deleteQaEntry,
    updatePrefs,
    updateReminder,
  } = useGitaStore(verses.length || 701);

  const t = getStrings(store.prefs.uiLocale);
  const isHiUi = store.prefs.uiLocale === 'hi';

  const navItems: {
    id: AppTab;
    label: string;
    icon: React.ComponentType<{className?: string}>;
  }[] = [
    {id: 'today', label: t.nav.today, icon: Sun},
    {id: 'chapters', label: t.nav.chapters, icon: BookOpen},
    {id: 'ask', label: t.nav.ask, icon: MessageSquareQuote},
    {id: 'explore', label: t.nav.explore, icon: Compass},
    {id: 'saved', label: t.nav.saved, icon: Bookmark},
  ];

  const {
    audioState,
    playVerse,
    playQueue,
    skipNextInQueue,
    skipPrevInQueue,
    stop: stopAudio,
    seek: seekAudio,
    setPlaybackRate,
    toggleLoop,
    checkIsCached,
  } = useHumanAudio(undefined, store.prefs.uiLocale);

  const selectedVerse = selectedVerseId ? versesById.get(selectedVerseId) || null : null;
  const selectedVerseIdx = selectedVerse ? selectedVerse.index - 1 : -1;

  const canGoPrev = selectedVerseIdx > 0;
  const canGoNext =
    selectedVerseIdx >= 0 &&
    selectedVerseIdx < verses.length - 1 &&
    isVerseUnlocked(verses[selectedVerseIdx + 1].index);

  const rememberLastVerse = useCallback((verseId: string) => {
    setLastOpenedVerseId(verseId);
    try {
      window.localStorage.setItem('geeta-darshan:last-verse-id', verseId);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleOpenVerse = useCallback(
    (verse: GitaVerse) => {
      setSelectedVerseId(verse.id);
      rememberLastVerse(verse.id);
    },
    [rememberLastVerse],
  );

  const handlePrevVerse = useCallback(() => {
    if (selectedVerseIdx > 0) {
      const prevVerse = verses[selectedVerseIdx - 1];
      setSelectedVerseId(prevVerse.id);
      rememberLastVerse(prevVerse.id);
    }
  }, [selectedVerseIdx, verses, rememberLastVerse]);

  const handleNextVerse = useCallback(() => {
    if (selectedVerseIdx >= 0 && selectedVerseIdx < verses.length - 1) {
      const next = verses[selectedVerseIdx + 1];
      if (isVerseUnlocked(next.index)) {
        setSelectedVerseId(next.id);
        rememberLastVerse(next.id);
      }
    }
  }, [selectedVerseIdx, verses, isVerseUnlocked, rememberLastVerse]);

  const lastOpenedVerse = useMemo(() => {
    if (!lastOpenedVerseId) return null;
    const found = versesById.get(lastOpenedVerseId) || null;
    if (!found || !isVerseUnlocked(found.index)) return null;
    return found;
  }, [lastOpenedVerseId, versesById, isVerseUnlocked]);

  const nextUnreadTodayVerse = useMemo(() => {
    if (verses.length === 0) return null;
    const batch = verses.slice(todayBatchRange.start - 1, todayBatchRange.end);
    return batch.find(v => !readSet.has(v.id)) || batch[0] || verses[0] || null;
  }, [verses, todayBatchRange, readSet]);

  // Clean notification deep-link query params after reading them on launch
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.has('tab') || params.has('verse')) {
      params.delete('tab');
      params.delete('verse');
      const nextSearch = params.toString();
      const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', cleanUrl);
    }
  }, []);

  // Handle Service Worker notification click messages when app is already open (Android & iOS PWA)
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.serviceWorker) return;
    const handleSwMessage = (event: MessageEvent) => {
      const payload = event.data;
      if (!payload || payload.type !== 'GEETA_NOTIFICATION_NAVIGATE') return;
      if (typeof payload.tab === 'string' && VALID_TABS.has(payload.tab as AppTab)) {
        setActiveTab(payload.tab as AppTab);
      }
      if (typeof payload.verseId === 'string' && /^\d{1,2}\.\d{1,3}$/.test(payload.verseId)) {
        setSelectedVerseId(payload.verseId);
        rememberLastVerse(payload.verseId);
      } else {
        setSelectedVerseId(null);
      }
    };
    navigator.serviceWorker.addEventListener('message', handleSwMessage);
    return () => {
      navigator.serviceWorker.removeEventListener('message', handleSwMessage);
    };
  }, [rememberLastVerse]);

  const handleSwitchUiLocale = useCallback(
    (locale: UiLocale) => {
      updatePrefs({
        uiLocale: locale,
        language: locale === 'hi' && store.prefs.language === 'en' ? 'hi' : store.prefs.language,
      });
    },
    [updatePrefs, store.prefs.language],
  );

  const activeAudioVerse = audioState.activeVerseId
    ? versesById.get(audioState.activeVerseId) || null
    : null;

  return (
    <div className="min-h-dvh w-full max-w-full overflow-x-clip flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Top Bar — Strict 3-Zone Contract on Desktop, Safe-Area Aware on Mobile */}
      <header className="sticky top-0 z-30 w-full pt-[env(safe-area-inset-top,0px)] border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/95 backdrop-blur-md">
        <div className="w-full max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4 md:gap-8">
          {/* Zone 1: Brand Emblem & Single-line Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className="inline-flex items-center gap-2.5 min-w-0 shrink overflow-hidden whitespace-nowrap cursor-pointer"
          >
            <img
              src="/app-icon.png"
              alt="Geeta Darshan app icon"
              referrerPolicy="no-referrer"
              className="w-8 h-8 md:w-9 md:h-9 rounded-lg object-cover shrink-0 shadow-xs"
            />
            <span
              className={`${
                isHiUi
                  ? 'font-devanagari text-xl sm:text-2xl md:text-[26px]'
                  : 'font-display text-2xl sm:text-[26px] md:text-[28px]'
              } font-semibold tracking-tight text-[var(--text-primary)] truncate`}
            >
              {t.brand}
            </span>
          </button>

          {/* Zone 2: 5 Clean Single-Line Text Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium shrink-0"
          >
            {navItems.map(item => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[var(--accent-primary)] text-[var(--text-primary)]'
                      : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Preferences — always visible on mobile and desktop */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setPrefsOpen(true)}
              aria-label={t.header.preferences}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 sm:px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface)] shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              <span>{t.header.preferences}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-9 pb-32 md:pb-16">
        <PWAInstallBanner locale={store.prefs.uiLocale} />
        {loadError ? (
          <div className="max-w-lg mx-auto my-16 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-8 text-center space-y-3">
            <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
              {t.loading.errorTitle}
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">{loadError}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] px-5 py-2 rounded-lg bg-[var(--accent-primary)] text-sm font-medium text-[var(--accent-on-primary)] cursor-pointer"
            >
              {t.loading.retry}
            </button>
          </div>
        ) : !dataset ? (
          <div className="py-24 flex flex-col items-center justify-center gap-3 text-[var(--text-muted)]">
            <Loader2 className="w-6 h-6 animate-spin text-[var(--accent-primary)]" />
            <p className="text-sm">{t.loading.archive}</p>
          </div>
        ) : (
          <>
            {activeTab === 'today' && (
              <TodayView
                verses={verses}
                chaptersByNum={chaptersByNum}
                journeyDay={journeyDay}
                unlockedCount={unlockedCount}
                todayBatchRange={todayBatchRange}
                countdownLabel={countdownLabel}
                browseAllEnabled={store.browseAllEnabled}
                onSetBrowseAll={setBrowseAll}
                onUnlockNextPreview={unlockNextBatchPreview}
                readSet={readSet}
                bookmarkSet={bookmarkSet}
                streak={store.streak}
                prefs={store.prefs}
                onToggleUiLocale={handleSwitchUiLocale}
                onOpenVerse={handleOpenVerse}
                onToggleRead={toggleReadVerse}
                onToggleBookmark={toggleBookmark}
                audioState={audioState}
                onPlayVerse={playVerse}
                onPlayQueue={playQueue}
                lastOpenedVerse={lastOpenedVerse}
                onOpenPreferences={() => setPrefsOpen(true)}
                onGoToAskGita={() => setActiveTab('ask')}
              />
            )}

            {activeTab === 'chapters' && (
              <ChaptersView
                chapters={chapters}
                verses={verses}
                unlockedCount={unlockedCount}
                browseAllEnabled={store.browseAllEnabled}
                onSetBrowseAll={setBrowseAll}
                isVerseUnlocked={isVerseUnlocked}
                readSet={readSet}
                bookmarkSet={bookmarkSet}
                prefs={store.prefs}
                onOpenVerse={handleOpenVerse}
                onToggleBookmark={toggleBookmark}
                audioState={audioState}
                onPlayVerse={playVerse}
              />
            )}

            {activeTab === 'ask' && (
              <AskGitaView
                versesById={versesById}
                prefs={store.prefs}
                qaHistory={store.qaHistory}
                onAddQaEntry={addQaEntry}
                onDeleteQaEntry={deleteQaEntry}
                onOpenVerse={handleOpenVerse}
                bookmarkSet={bookmarkSet}
                onToggleBookmark={toggleBookmark}
                audioState={audioState}
                onPlayVerse={playVerse}
              />
            )}

            {activeTab === 'explore' && (
              <ExploreView
                versesById={versesById}
                prefs={store.prefs}
                bookmarkSet={bookmarkSet}
                onOpenVerse={handleOpenVerse}
                onToggleBookmark={toggleBookmark}
                audioState={audioState}
                onPlayVerse={playVerse}
              />
            )}

            {activeTab === 'saved' && (
              <SavedView
                versesById={versesById}
                bookmarks={store.bookmarks}
                notes={store.notes}
                qaHistory={store.qaHistory}
                reminder={store.reminder}
                streak={store.streak}
                readCount={readSet.size}
                totalVerses={verses.length}
                journeyDay={journeyDay}
                previewVerse={nextUnreadTodayVerse}
                prefs={store.prefs}
                onOpenVerse={handleOpenVerse}
                onToggleBookmark={toggleBookmark}
                onDeleteNote={verseId => saveNote(verseId, '')}
                onDeleteQaEntry={deleteQaEntry}
                onUpdateReminder={updateReminder}
                onGoToToday={() => setActiveTab('today')}
                onGoToAskGita={() => setActiveTab('ask')}
                onOpenFeedback={() => setFeedbackOpen(true)}
              />
            )}
          </>
        )}
      </main>

      {/* Quiet Editorial Footer with Feedback & Honorary Mentions Links */}
      <footer className="hidden md:block border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
        <div className="max-w-6xl mx-auto px-6 lg:px-8 py-6 flex items-center justify-between gap-6 text-xs text-[var(--text-muted)]">
          <p className="truncate">{t.footer.tagline}</p>
          <div className="flex items-center gap-5 shrink-0">
            <button
              type="button"
              onClick={() => setFeedbackOpen(true)}
              className="font-medium text-[var(--text-secondary)] hover:text-[var(--accent-primary)] cursor-pointer whitespace-nowrap"
            >
              {t.footer.feedback}
            </button>
            <button
              type="button"
              onClick={() => setSourcesOpen(true)}
              className="font-medium text-[var(--text-secondary)] hover:text-[var(--accent-primary)] cursor-pointer whitespace-nowrap"
            >
              {t.footer.credits}
            </button>
            <button
              type="button"
              onClick={() => setPrefsOpen(true)}
              className="font-medium text-[var(--text-secondary)] hover:text-[var(--accent-primary)] cursor-pointer whitespace-nowrap"
            >
              {t.footer.themeButton}
            </button>
          </div>
        </div>
      </footer>

      {/* Floating Compact Human Recitation Bar */}
      {activeAudioVerse && !selectedVerse && (
        <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:bottom-5 right-4 left-4 md:left-auto md:w-[26rem] z-40 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 sm:px-4 py-3 shadow-lg flex items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => handleOpenVerse(activeAudioVerse)}
            className="text-left min-w-0 flex-1 cursor-pointer"
          >
            <p className="text-xs font-medium text-[var(--accent-primary)] tabular-nums truncate">
              {audioState.queueActive
                ? t.reader.miniPlayerQueueLabel(
                    audioState.queueLabel || '',
                    audioState.queueIndex + 1,
                    audioState.queueTotal,
                    activeAudioVerse.id,
                  )
                : t.reader.miniPlayerLabel(activeAudioVerse.id)}
            </p>
            <p className="font-devanagari text-xs text-[var(--text-secondary)] truncate mt-0.5">
              {activeAudioVerse.sanskrit.replace(/\n+/g, ' ')}
            </p>
          </button>
          <div className="flex items-center gap-1 shrink-0">
            {audioState.queueActive && (
              <button
                type="button"
                onClick={skipPrevInQueue}
                disabled={audioState.queueIndex <= 0}
                aria-label="Previous shlok recitation"
                className="min-h-[38px] min-w-[34px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
              >
                <SkipBack className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => playVerse(activeAudioVerse)}
              aria-label={audioState.isPlaying ? 'Pause recitation' : 'Play recitation'}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-[var(--accent-primary)] text-[var(--accent-on-primary)] cursor-pointer"
            >
              {audioState.isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : audioState.isPlaying ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4 ml-0.5" />
              )}
            </button>
            {audioState.queueActive && (
              <button
                type="button"
                onClick={skipNextInQueue}
                disabled={audioState.queueIndex >= audioState.queueTotal - 1}
                aria-label="Next shlok recitation"
                className="min-h-[38px] min-w-[34px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={stopAudio}
              aria-label="Stop recitation"
              className="min-h-[38px] min-w-[34px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Fixed Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5 h-[68px] items-center">
          {navItems.map(item => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[54px] min-w-0 px-0.5 flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'
                }`}
              >
                <Icon className="w-6 h-6 shrink-0" />
                <span
                  className={`${
                    isHiUi ? 'font-devanagari text-[11.5px] sm:text-xs' : 'text-xs'
                  } ${
                    active ? 'font-semibold' : 'font-medium'
                  } leading-tight tracking-tight whitespace-nowrap truncate max-w-full`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals & Indicators */}
      <ShlokReaderModal
        verse={selectedVerse}
        chapter={selectedVerse ? chaptersByNum.get(selectedVerse.chapter) : undefined}
        totalVerses={verses.length || 701}
        onClose={() => setSelectedVerseId(null)}
        onPrev={handlePrevVerse}
        onNext={handleNextVerse}
        hasPrev={canGoPrev}
        hasNext={canGoNext}
        prefs={store.prefs}
        isBookmarked={selectedVerse ? bookmarkSet.has(selectedVerse.id) : false}
        isRead={selectedVerse ? readSet.has(selectedVerse.id) : false}
        note={selectedVerse ? store.notes[selectedVerse.id] : undefined}
        onToggleBookmark={toggleBookmark}
        onToggleRead={toggleReadVerse}
        onSaveNote={saveNote}
        audioState={audioState}
        onPlayVerse={playVerse}
        onSeekAudio={seekAudio}
        onSetPlaybackRate={setPlaybackRate}
        onToggleLoop={toggleLoop}
        checkIsCached={checkIsCached}
      />

      <PreferencesDrawer
        open={prefsOpen}
        onClose={() => setPrefsOpen(false)}
        prefs={store.prefs}
        onUpdatePrefs={updatePrefs}
        browseAllEnabled={store.browseAllEnabled}
        onToggleBrowseAll={toggleBrowseAll}
        onOpenSources={() => setSourcesOpen(true)}
        onOpenFeedback={() => setFeedbackOpen(true)}
      />

      <SourcesModal
        open={sourcesOpen}
        onClose={() => setSourcesOpen(false)}
        locale={store.prefs.uiLocale}
      />

      <FeedbackModal
        open={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        locale={store.prefs.uiLocale}
      />

      <OfflineIndicator locale={store.prefs.uiLocale} />
    </div>
  );
}
