import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {onAuthStateChanged, type User} from 'firebase/auth';
import {
  auth,
  deleteCloudNote,
  deleteCloudQaEntry,
  isOfflineFirestoreError,
  loadCloudBackup,
  sanitizeFirestoreId,
  saveCloudNote,
  saveCloudProfile,
  saveCloudQaEntry,
  signInWithGoogleAccount,
  signOutGoogleAccount,
  type CloudProfileData,
} from '../lib/firebase';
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

export type CloudSyncStatus =
  | 'signed-out'
  | 'restoring'
  | 'saving'
  | 'synced'
  | 'offline'
  | 'error';

export interface CloudBackupUser {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}

export interface CloudBackupController {
  user: CloudBackupUser | null;
  authReady: boolean;
  status: CloudSyncStatus;
  lastSyncedAt: string | null;
  errorMessage: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  syncNow: () => Promise<void>;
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

function extractCloudProfile(state: PersistedState): CloudProfileData {
  return {
    journeyStartDate: state.journeyStartDate,
    bonusUnlockDays: state.bonusUnlockDays,
    browseAllEnabled: state.browseAllEnabled,
    readVerseIds: state.readVerseIds,
    bookmarks: state.bookmarks,
    streak: state.streak,
    reminder: {
      enabled: state.reminder.enabled,
      time: state.reminder.time,
    },
    prefs: state.prefs,
  };
}

function hashProfile(profile: CloudProfileData): string {
  return JSON.stringify(profile);
}

function mergeUniqueStrings(primary: string[], secondary: string[], maxLen: number): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of [...primary, ...secondary]) {
    if (!seen.has(item)) {
      seen.add(item);
      out.push(item);
      if (out.length >= maxLen) break;
    }
  }
  return out;
}

function mergeStreaks(local: StreakData, cloud: StreakData): StreakData {
  const longestStreak = Math.max(local.longestStreak, cloud.longestStreak);
  if (!local.lastReadDate && !cloud.lastReadDate) {
    return {
      currentStreak: Math.max(local.currentStreak, cloud.currentStreak),
      longestStreak,
      lastReadDate: null,
    };
  }
  if (!local.lastReadDate) return {...cloud, longestStreak};
  if (!cloud.lastReadDate) return {...local, longestStreak};
  if (cloud.lastReadDate > local.lastReadDate) {
    return {...cloud, longestStreak};
  }
  if (local.lastReadDate > cloud.lastReadDate) {
    return {...local, longestStreak};
  }
  return {
    currentStreak: Math.max(local.currentStreak, cloud.currentStreak),
    longestStreak,
    lastReadDate: cloud.lastReadDate,
  };
}

export function useGitaStore(totalVerses: number) {
  const [store, setStore] = useState<PersistedState>(loadInitialState);
  const [todayKey, setTodayKey] = useState<string>(getLocalDateKey());
  const [countdownLabel, setCountdownLabel] = useState<string>('');

  // Cloud backup & restore state
  const [cloudUser, setCloudUser] = useState<CloudBackupUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('signed-out');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const storeRef = useRef<PersistedState>(store);
  storeRef.current = store;

  const activeUidRef = useRef<string | null>(null);
  const cloudProfileExistsRef = useRef(false);
  const cloudBootstrappedRef = useRef(false);
  const cloudNoteIdsRef = useRef<Set<string>>(new Set());
  const cloudQaIdsRef = useRef<Set<string>>(new Set());
  const noteSyncQueueRef = useRef<Map<string, Promise<void>>>(new Map());
  const lastSavedProfileHashRef = useRef<string>('');
  const syncTimerRef = useRef<number | null>(null);

  // Persist changes to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore storage quota issues
    }
  }, [store]);

  const hydrateAndSyncAccount = useCallback(async (uid: string) => {
    setSyncStatus('restoring');
    setSyncError(null);
    cloudBootstrappedRef.current = false;

    try {
      const snapshot = await loadCloudBackup(uid);
      // Bail if user signed out or switched accounts mid-flight
      if (activeUidRef.current !== uid) return;

      const local = storeRef.current;

      if (snapshot.exists && snapshot.profile) {
        const cloudProf = snapshot.profile;
        const mergedJourneyStart =
          local.journeyStartDate && local.journeyStartDate < cloudProf.journeyStartDate
            ? local.journeyStartDate
            : cloudProf.journeyStartDate;

        const mergedReadIds = mergeUniqueStrings(cloudProf.readVerseIds, local.readVerseIds, 701);
        const mergedBookmarks = mergeUniqueStrings(cloudProf.bookmarks, local.bookmarks, 701);
        const mergedStreak = mergeStreaks(local.streak, cloudProf.streak);

        // Merge notes: keep newer timestamp if present on both devices
        const mergedNotes: Record<string, VerseNote> = {...snapshot.notes};
        const notesToPush: {verseId: string; text: string; exists: boolean}[] = [];

        for (const [verseId, localNote] of Object.entries(local.notes)) {
          const cloudNote = snapshot.notes[verseId];
          if (!cloudNote) {
            mergedNotes[verseId] = localNote;
            notesToPush.push({verseId, text: localNote.text, exists: false});
          } else if (localNote.updatedAt > cloudNote.updatedAt && localNote.text !== cloudNote.text) {
            mergedNotes[verseId] = localNote;
            notesToPush.push({verseId, text: localNote.text, exists: true});
          }
        }

        // Merge Q&A entries by sanitized document ID
        const qaBySanitizedId = new Map<string, AskGitaEntry>();
        for (const entry of snapshot.qaHistory) {
          qaBySanitizedId.set(sanitizeFirestoreId(entry.id), entry);
        }
        const qaToPush: AskGitaEntry[] = [];
        for (const entry of local.qaHistory) {
          const sid = sanitizeFirestoreId(entry.id);
          if (!qaBySanitizedId.has(sid)) {
            qaBySanitizedId.set(sid, entry);
            qaToPush.push(entry);
          }
        }
        const mergedQa = Array.from(qaBySanitizedId.values())
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .slice(0, 30);

        const mergedState: PersistedState = {
          ...local,
          journeyStartDate: mergedJourneyStart,
          bonusUnlockDays: Math.min(100, Math.max(local.bonusUnlockDays, cloudProf.bonusUnlockDays)),
          browseAllEnabled: cloudProf.browseAllEnabled,
          readVerseIds: mergedReadIds,
          bookmarks: mergedBookmarks,
          streak: mergedStreak,
          reminder: {
            ...local.reminder,
            enabled: cloudProf.reminder.enabled,
            time: cloudProf.reminder.time,
          },
          prefs: cloudProf.prefs,
          notes: mergedNotes,
          qaHistory: mergedQa,
        };

        cloudProfileExistsRef.current = true;
        cloudNoteIdsRef.current = new Set(Object.keys(snapshot.notes));
        cloudQaIdsRef.current = new Set(
          snapshot.qaHistory.map(item => sanitizeFirestoreId(item.id)),
        );

        const mergedProfile = extractCloudProfile(mergedState);
        const cloudHash = hashProfile(cloudProf);
        const mergedHash = hashProfile(mergedProfile);
        lastSavedProfileHashRef.current = mergedHash;

        setStore(mergedState);

        // Push any local-only progress back to cloud so both devices stay in sync
        if (mergedHash !== cloudHash) {
          await saveCloudProfile(uid, mergedProfile, true);
        }

        for (const noteItem of notesToPush) {
          await saveCloudNote(uid, noteItem.verseId, noteItem.text, noteItem.exists);
          cloudNoteIdsRef.current.add(noteItem.verseId);
        }

        for (const qaItem of qaToPush.slice(0, 30)) {
          const savedId = await saveCloudQaEntry(uid, qaItem);
          cloudQaIdsRef.current.add(savedId);
        }
      } else {
        // First time backing up this user's local study data to Firestore
        const initialProfile = extractCloudProfile(local);
        await saveCloudProfile(uid, initialProfile, false);
        if (activeUidRef.current !== uid) return;

        cloudProfileExistsRef.current = true;
        lastSavedProfileHashRef.current = hashProfile(initialProfile);
        cloudNoteIdsRef.current = new Set();
        cloudQaIdsRef.current = new Set();

        const noteEntries = Object.entries(local.notes).slice(0, 200);
        for (const [verseId, note] of noteEntries) {
          if (note.text.trim()) {
            await saveCloudNote(uid, verseId, note.text, false);
            cloudNoteIdsRef.current.add(verseId);
          }
        }

        for (const entry of local.qaHistory.slice(0, 30)) {
          const savedId = await saveCloudQaEntry(uid, entry);
          cloudQaIdsRef.current.add(savedId);
        }
      }

      if (activeUidRef.current !== uid) return;
      cloudBootstrappedRef.current = true;
      setSyncStatus('synced');
      setLastSyncedAt(new Date().toISOString());
    } catch (err) {
      if (activeUidRef.current !== uid) return;
      if (isOfflineFirestoreError(err) || (typeof navigator !== 'undefined' && !navigator.onLine)) {
        setSyncStatus('offline');
        setSyncError(null);
      } else {
        setSyncStatus('error');
        setSyncError(
          storeRef.current.prefs.uiLocale === 'hi'
            ? 'क्लाउड बैकअप अभी सिंक नहीं हो सका। आपका डेटा इस डिवाइस पर सुरक्षित है।'
            : 'Could not sync with cloud backup right now. Your progress remains safe on this device.',
        );
      }
    }
  }, []);

  // Listen to Firebase Auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser: User | null) => {
      setAuthReady(true);
      if (firebaseUser && firebaseUser.emailVerified) {
        activeUidRef.current = firebaseUser.uid;
        setCloudUser({
          uid: firebaseUser.uid,
          displayName: firebaseUser.displayName,
          email: firebaseUser.email,
          photoURL: firebaseUser.photoURL,
        });
        void hydrateAndSyncAccount(firebaseUser.uid);
      } else {
        activeUidRef.current = null;
        cloudProfileExistsRef.current = false;
        cloudBootstrappedRef.current = false;
        cloudNoteIdsRef.current = new Set();
        cloudQaIdsRef.current = new Set();
        lastSavedProfileHashRef.current = '';
        setCloudUser(null);
        setSyncStatus('signed-out');
        setSyncError(null);
      }
    });
    return () => unsubscribe();
  }, [hydrateAndSyncAccount]);

  // Debounced automatic profile backup whenever signed-in user updates study state
  useEffect(() => {
    const uid = activeUidRef.current;
    if (!uid || !cloudUser || !cloudBootstrappedRef.current) return;

    const profile = extractCloudProfile(store);
    const nextHash = hashProfile(profile);
    if (nextHash === lastSavedProfileHashRef.current) return;

    if (syncTimerRef.current) {
      window.clearTimeout(syncTimerRef.current);
    }

    setSyncStatus('saving');
    syncTimerRef.current = window.setTimeout(async () => {
      if (activeUidRef.current !== uid) return;
      try {
        await saveCloudProfile(uid, profile, cloudProfileExistsRef.current);
        cloudProfileExistsRef.current = true;
        lastSavedProfileHashRef.current = nextHash;
        setSyncStatus('synced');
        setLastSyncedAt(new Date().toISOString());
        setSyncError(null);
      } catch (err) {
        if (isOfflineFirestoreError(err) || (typeof navigator !== 'undefined' && !navigator.onLine)) {
          setSyncStatus('offline');
        } else {
          setSyncStatus('error');
        }
      }
    }, 1500);

    return () => {
      if (syncTimerRef.current) {
        window.clearTimeout(syncTimerRef.current);
      }
    };
  }, [store, cloudUser]);

  // Re-sync automatically when device returns online while signed in
  useEffect(() => {
    const onOnline = () => {
      const uid = activeUidRef.current;
      if (uid) {
        void hydrateAndSyncAccount(uid);
      }
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [hydrateAndSyncAccount]);

  const handleCloudSignIn = useCallback(async () => {
    setSyncError(null);
    try {
      await signInWithGoogleAccount();
    } catch (err) {
      const code = (err as {code?: string})?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      setSyncError(
        storeRef.current.prefs.uiLocale === 'hi'
          ? 'साइन इन पूरा नहीं हो सका। कृपया पुनः प्रयास करें।'
          : 'Sign-in did not complete. Please try again in a moment.',
      );
    }
  }, []);

  const handleCloudSignOut = useCallback(async () => {
    setSyncError(null);
    try {
      await signOutGoogleAccount();
    } catch {
      setSyncError(
        storeRef.current.prefs.uiLocale === 'hi'
          ? 'साइन आउट नहीं हो सका। कृपया पुनः प्रयास करें।'
          : 'Could not sign out right now. Please try again.',
      );
    }
  }, []);

  const handleCloudSyncNow = useCallback(async () => {
    const uid = activeUidRef.current;
    if (!uid) return;
    await hydrateAndSyncAccount(uid);
  }, [hydrateAndSyncAccount]);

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

  // Daily browser notification scheduler when tab/PWA is open
  useEffect(() => {
    if (!store.reminder.enabled) return;
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;

    const checkReminder = async () => {
      const now = new Date();
      const currentKey = getLocalDateKey(now);
      if (store.reminder.lastNotifiedDate === currentKey) return;
      const [h, m] = store.reminder.time.split(':').map(Number);
      if (now.getHours() > h || (now.getHours() === h && now.getMinutes() >= m)) {
        const isHi = store.prefs.uiLocale === 'hi';
        const title = isHi
          ? 'गीता दर्शन — आज के १० श्लोक तैयार हैं'
          : 'Geeta Darshan — Today’s 10 Shloks Are Ready';
        const options: NotificationOptions = {
          body: isHi
            ? 'आज के १० भगवद्गीता श्लोक पढ़ने और सुनने के लिए ५ शांत मिनट निकालें।'
            : 'Take 5 quiet minutes to read and listen to today’s Bhagavad Gita verses.',
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag: 'geeta-daily-reminder',
        };
        try {
          const reg = await navigator.serviceWorker?.getRegistration();
          if (reg && 'showNotification' in reg) {
            await reg.showNotification(title, options);
          } else {
            new Notification(title, options);
          }
        } catch {
          // Ignore notification permission errors
        }
        setStore(prev => ({
          ...prev,
          reminder: {...prev.reminder, lastNotifiedDate: currentKey},
        }));
      }
    };

    checkReminder();
    const interval = window.setInterval(checkReminder, 60000);
    return () => window.clearInterval(interval);
  }, [
    store.reminder.enabled,
    store.reminder.time,
    store.reminder.lastNotifiedDate,
    store.prefs.uiLocale,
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

  const ensureParentProfileReady = useCallback(async (uid: string) => {
    if (cloudProfileExistsRef.current) return;
    const profile = extractCloudProfile(storeRef.current);
    await saveCloudProfile(uid, profile, false);
    cloudProfileExistsRef.current = true;
    lastSavedProfileHashRef.current = hashProfile(profile);
  }, []);

  const saveNote = useCallback(
    (verseId: string, text: string) => {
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

      const uid = activeUidRef.current;
      if (uid && cloudBootstrappedRef.current) {
        const previous = noteSyncQueueRef.current.get(verseId) || Promise.resolve();
        const nextTask = previous
          .catch(() => undefined)
          .then(async () => {
            if (activeUidRef.current !== uid) return;
            setSyncStatus('saving');
            try {
              await ensureParentProfileReady(uid);
              if (!trimmed) {
                if (cloudNoteIdsRef.current.has(verseId)) {
                  await deleteCloudNote(uid, verseId);
                  cloudNoteIdsRef.current.delete(verseId);
                }
              } else {
                const exists = cloudNoteIdsRef.current.has(verseId);
                await saveCloudNote(uid, verseId, trimmed, exists);
                cloudNoteIdsRef.current.add(verseId);
              }
              setSyncStatus('synced');
              setLastSyncedAt(new Date().toISOString());
            } catch (err) {
              if (isOfflineFirestoreError(err)) {
                setSyncStatus('offline');
              } else {
                setSyncStatus('error');
              }
            }
          });
        noteSyncQueueRef.current.set(verseId, nextTask);
      }
    },
    [ensureParentProfileReady],
  );

  const addQaEntry = useCallback(
    (entry: AskGitaEntry) => {
      const normalizedEntry: AskGitaEntry = {
        ...entry,
        id: sanitizeFirestoreId(entry.id),
      };
      setStore(prev => ({
        ...prev,
        qaHistory: [normalizedEntry, ...prev.qaHistory].slice(0, 30),
      }));

      const uid = activeUidRef.current;
      if (uid && cloudBootstrappedRef.current) {
        void (async () => {
          setSyncStatus('saving');
          try {
            await ensureParentProfileReady(uid);
            const savedId = await saveCloudQaEntry(uid, normalizedEntry);
            cloudQaIdsRef.current.add(savedId);
            setSyncStatus('synced');
            setLastSyncedAt(new Date().toISOString());
          } catch (err) {
            if (isOfflineFirestoreError(err)) {
              setSyncStatus('offline');
            } else {
              setSyncStatus('error');
            }
          }
        })();
      }
    },
    [ensureParentProfileReady],
  );

  const deleteQaEntry = useCallback((id: string) => {
    setStore(prev => ({
      ...prev,
      qaHistory: prev.qaHistory.filter(item => item.id !== id),
    }));

    const uid = activeUidRef.current;
    if (uid && cloudBootstrappedRef.current) {
      const sid = sanitizeFirestoreId(id);
      if (cloudQaIdsRef.current.has(sid)) {
        void (async () => {
          setSyncStatus('saving');
          try {
            await deleteCloudQaEntry(uid, sid);
            cloudQaIdsRef.current.delete(sid);
            setSyncStatus('synced');
            setLastSyncedAt(new Date().toISOString());
          } catch (err) {
            if (isOfflineFirestoreError(err)) {
              setSyncStatus('offline');
            } else {
              setSyncStatus('error');
            }
          }
        })();
      }
    }
  }, []);

  const updatePrefs = useCallback((patch: Partial<ReadingPreferences>) => {
    setStore(prev => ({
      ...prev,
      prefs: {...prev.prefs, ...patch},
    }));
  }, []);

  const updateReminder = useCallback((patch: Partial<ReminderConfig>) => {
    setStore(prev => ({
      ...prev,
      reminder: {...prev.reminder, ...patch},
    }));
  }, []);

  const cloudBackup: CloudBackupController = useMemo(
    () => ({
      user: cloudUser,
      authReady,
      status: syncStatus,
      lastSyncedAt,
      errorMessage: syncError,
      signIn: handleCloudSignIn,
      signOut: handleCloudSignOut,
      syncNow: handleCloudSyncNow,
    }),
    [
      cloudUser,
      authReady,
      syncStatus,
      lastSyncedAt,
      syncError,
      handleCloudSignIn,
      handleCloudSignOut,
      handleCloudSyncNow,
    ],
  );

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
    cloudBackup,
  };
}
