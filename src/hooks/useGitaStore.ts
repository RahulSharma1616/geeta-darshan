import {useCallback, useEffect, useMemo, useState} from 'react';
import {showGeetaReminderNotification} from '../lib/notifications';
import type {
  AskGitaEntry,
  ReadingPreferences,
  ReminderConfig,
  StreakData,
  VerseNote,
} from '../types/gita';

const STORAGE_KEY = 'geeta-darshan:state:v1';

interface PersistedState {
  journeyStartDate: string; // YYYY-MM-DD local date
  bonusUnlockDays: number; // Optional user-triggered extra days
  browseAllEnabled: boolean;
  readVerseIds: string[];
  bookmarks: string[];
  notes: Record<string, VerseNote>;
  qaHistory: AskGitaEntry[];
  reminder: ReminderConfig;
  streak: StreakData;
  prefs: ReadingPreferences;
}

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDaysBetween(startDateKey: string, endDateKey: string): number {
  const [sy, sm, sd] = startDateKey.split('-').map(Number);
  const [ey, em, ed] = endDateKey.split('-').map(Number);
  const start = new Date(sy, sm - 1, sd).getTime();
  const end = new Date(ey, em - 1, ed).getTime();
  return Math.max(0, Math.floor((end - start) / (1000 * 60 * 60 * 24)));
}

function detectDefaultUiLocale(): 'en' | 'hi' {
  if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('hi')) {
    return 'hi';
  }
  return 'en';
}

const DEFAULT_STATE: PersistedState = {
  journeyStartDate: getLocalDateKey(),
  bonusUnlockDays: 0,
  browseAllEnabled: false,
  readVerseIds: [],
  bookmarks: ['2.47'],
  notes: {},
  qaHistory: [],
  reminder: {
    enabled: false,
    time: '07:00',
    lastNotifiedDate: null,
  },
  streak: {
    currentStreak: 0,
    longestStreak: 0,
    lastReadDate: null,
  },
  prefs: {
    theme: 'parchment',
    fontSize: 'md',
    language: 'both',
    uiLocale: detectDefaultUiLocale(),
    showTransliteration: true,
    showWordMeanings: false,
  },
};

function loadInitialState(): PersistedState {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const rawTheme = (parsed.prefs as {theme?: string} | undefined)?.theme;
    const migratedTheme =
      rawTheme === 'sepia'
        ? 'warm'
        : rawTheme === 'night' || rawTheme === 'warm' || rawTheme === 'parchment'
          ? rawTheme
          : DEFAULT_STATE.prefs.theme;

    return {
      ...DEFAULT_STATE,
      ...parsed,
      reminder: {...DEFAULT_STATE.reminder, ...(parsed.reminder || {})},
      streak: {...DEFAULT_STATE.streak, ...(parsed.streak || {})},
      prefs: {
        ...DEFAULT_STATE.prefs,
        ...(parsed.prefs || {}),
        theme: migratedTheme,
      },
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function useGitaStore(totalVerses: number) {
  const [store, setStore] = useState<PersistedState>(loadInitialState);
  const [todayKey, setTodayKey] = useState<string>(getLocalDateKey());
  const [countdownLabel, setCountdownLabel] = useState<string>('');

  // Persist changes to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore storage quota issues
    }
  }, [store]);

  // Apply Parchment / Warm / Night theme class to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'warm', 'sepia');
    if (store.prefs.theme === 'night') {
      root.classList.add('dark');
    } else if (store.prefs.theme === 'warm') {
      root.classList.add('warm');
    }
    const themeColor =
      store.prefs.theme === 'night'
        ? '#141311'
        : store.prefs.theme === 'warm'
          ? '#FAF2E6'
          : '#FBF8F1';
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', themeColor);
    }
  }, [store.prefs.theme]);

  // Midnight unlock rollover & countdown timer
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const currentKey = getLocalDateKey(now);
      if (currentKey !== todayKey) {
        setTodayKey(currentKey);
      }
      const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      const diffMs = Math.max(0, tomorrow.getTime() - now.getTime());
      const hours = Math.floor(diffMs / (1000 * 60 * 60));
      const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      setCountdownLabel(`${hours}h ${String(minutes).padStart(2, '0')}m`);
    };

    updateClock();
    const id = window.setInterval(updateClock, 30000);
    return () => window.clearInterval(id);
  }, [todayKey]);

  // Daily browser notification scheduler: triggers strictly at the configured HH:MM
  useEffect(() => {
    if (!store.reminder.enabled) return;
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;

    const [h, m] = store.reminder.time.split(':').map(Number);
    if (!Number.isFinite(h) || !Number.isFinite(m)) return;

    let timeoutId: number | null = null;
    let cancelled = false;

    const clearScheduled = () => {
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
        timeoutId = null;
      }
    };

    const scheduleNext = () => {
      if (cancelled) return;
      clearScheduled();

      const now = new Date();
      const target = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        h,
        m,
        0,
        500,
      );
      if (target.getTime() <= now.getTime()) {
        target.setDate(target.getDate() + 1);
      }

      const delay = Math.max(500, target.getTime() - now.getTime());

      timeoutId = window.setTimeout(async () => {
        timeoutId = null;
        if (cancelled) return;

        const firedAt = new Date();
        const currentKey = getLocalDateKey(firedAt);

        // Fire only when current wall-clock time matches the exact set HH:MM
        // (prevents late notifications after device sleep or opening the app past set time)
        if (
          firedAt.getHours() === h &&
          firedAt.getMinutes() === m &&
          store.reminder.lastNotifiedDate !== currentKey
        ) {
          try {
            await showGeetaReminderNotification({
              uiLocale: store.prefs.uiLocale,
              tag: 'geeta-daily-reminder',
              journeyDay:
                getDaysBetween(store.journeyStartDate, currentKey) + 1 + store.bonusUnlockDays,
            });
          } catch {
            // Ignore notification permission errors
          }
          if (!cancelled) {
            setStore(prev => ({
              ...prev,
              reminder: {...prev.reminder, lastNotifiedDate: currentKey},
            }));
          }
          return;
        }

        scheduleNext();
      }, delay);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        // Resync timer after mobile sleep/Doze without firing missed past-time alerts
        scheduleNext();
      }
    };

    scheduleNext();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelled = true;
      clearScheduled();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [
    store.reminder.enabled,
    store.reminder.time,
    store.reminder.lastNotifiedDate,
    store.prefs.uiLocale,
    store.journeyStartDate,
    store.bonusUnlockDays,
  ]);

  // Compute daily unlock progress (10 shloks/day)
  const journeyDay = useMemo(() => {
    const elapsed = getDaysBetween(store.journeyStartDate, todayKey);
    return elapsed + 1 + store.bonusUnlockDays;
  }, [store.journeyStartDate, todayKey, store.bonusUnlockDays]);

  const unlockedCount = useMemo(() => {
    const maxVerses = totalVerses || 701;
    return Math.min(maxVerses, journeyDay * 10);
  }, [journeyDay, totalVerses]);

  const todayBatchRange = useMemo(() => {
    const maxVerses = totalVerses || 701;
    const end = Math.min(maxVerses, journeyDay * 10);
    const start = Math.max(1, end - 9);
    return {start, end};
  }, [journeyDay, totalVerses]);

  const isVerseUnlocked = useCallback(
    (verseIndex: number) => {
      if (store.browseAllEnabled) return true;
      return verseIndex <= unlockedCount;
    },
    [store.browseAllEnabled, unlockedCount],
  );

  const readSet = useMemo(() => new Set(store.readVerseIds), [store.readVerseIds]);
  const bookmarkSet = useMemo(() => new Set(store.bookmarks), [store.bookmarks]);

  const toggleBrowseAll = useCallback(() => {
    setStore(prev => ({...prev, browseAllEnabled: !prev.browseAllEnabled}));
  }, []);

  const setBrowseAll = useCallback((enabled: boolean) => {
    setStore(prev => ({...prev, browseAllEnabled: enabled}));
  }, []);

  const unlockNextBatchPreview = useCallback(() => {
    setStore(prev => ({...prev, bonusUnlockDays: Math.min(100, prev.bonusUnlockDays + 1)}));
  }, []);

  const toggleReadVerse = useCallback((verseId: string) => {
    setStore(prev => {
      const exists = prev.readVerseIds.includes(verseId);
      const nextRead = exists
        ? prev.readVerseIds.filter(id => id !== verseId)
        : [...prev.readVerseIds, verseId];

      if (exists) {
        return {...prev, readVerseIds: nextRead};
      }

      // Update reading streak when marking a verse read
      const today = getLocalDateKey();
      const {lastReadDate, currentStreak, longestStreak} = prev.streak;
      let nextStreak = currentStreak;

      if (!lastReadDate) {
        nextStreak = 1;
      } else if (lastReadDate === today) {
        nextStreak = Math.max(1, currentStreak);
      } else {
        const diff = getDaysBetween(lastReadDate, today);
        nextStreak = diff === 1 ? currentStreak + 1 : 1;
      }

      return {
        ...prev,
        readVerseIds: nextRead,
        streak: {
          currentStreak: nextStreak,
          longestStreak: Math.max(longestStreak, nextStreak),
          lastReadDate: today,
        },
      };
    });
  }, []);

  const toggleBookmark = useCallback((verseId: string) => {
    setStore(prev => {
      const exists = prev.bookmarks.includes(verseId);
      return {
        ...prev,
        bookmarks: exists
          ? prev.bookmarks.filter(id => id !== verseId)
          : [verseId, ...prev.bookmarks],
      };
    });
  }, []);

  const saveNote = useCallback((verseId: string, text: string) => {
    const trimmed = text.trim().slice(0, 3000);
    setStore(prev => {
      const nextNotes = {...prev.notes};
      if (!trimmed) {
        delete nextNotes[verseId];
      } else {
        nextNotes[verseId] = {text: trimmed, updatedAt: new Date().toISOString()};
      }
      return {...prev, notes: nextNotes};
    });
  }, []);

  const addQaEntry = useCallback((entry: AskGitaEntry) => {
    setStore(prev => ({
      ...prev,
      qaHistory: [entry, ...prev.qaHistory].slice(0, 30),
    }));
  }, []);

  const deleteQaEntry = useCallback((id: string) => {
    setStore(prev => ({
      ...prev,
      qaHistory: prev.qaHistory.filter(item => item.id !== id),
    }));
  }, []);

  const updatePrefs = useCallback((patch: Partial<ReadingPreferences>) => {
    setStore(prev => ({
      ...prev,
      prefs: {...prev.prefs, ...patch},
    }));
  }, []);

  const updateReminder = useCallback((patch: Partial<ReminderConfig>) => {
    setStore(prev => {
      const timeChanged = Boolean(patch.time && patch.time !== prev.reminder.time);
      return {
        ...prev,
        reminder: {
          ...prev.reminder,
          ...patch,
          ...(timeChanged ? {lastNotifiedDate: null} : {}),
        },
      };
    });
  }, []);

  return {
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
  };
}
