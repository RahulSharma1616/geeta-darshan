import {initializeApp} from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  AskGitaEntry,
  AskGitaMatchedVerse,
  FontScale,
  LanguageMode,
  ReadingPreferences,
  ReadingTheme,
  ReminderConfig,
  StreakData,
  UiLocale,
  VerseNote,
} from '../types/gita';

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({prompt: 'select_account'});

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map(provider => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function isOfflineFirestoreError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const msg = error.message.toLowerCase();
  return (
    msg.includes('offline') ||
    msg.includes('network') ||
    msg.includes('unavailable') ||
    msg.includes('failed to get document because the client is offline')
  );
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export async function signInWithGoogleAccount(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutGoogleAccount(): Promise<void> {
  await signOut(auth);
}

const DATE_KEY_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const TIME_REGEX = /^[0-9]{2}:[0-9]{2}$/;
const VERSE_ID_REGEX = /^[0-9]{1,2}\.[0-9]{1,3}$/;

export function sanitizeFirestoreId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || `entry_${Date.now()}`;
}

export function verseIdToNoteDocId(verseId: string): string {
  return sanitizeFirestoreId(verseId.replace('.', '_'));
}

export interface CloudProfileData {
  journeyStartDate: string;
  bonusUnlockDays: number;
  browseAllEnabled: boolean;
  readVerseIds: string[];
  bookmarks: string[];
  streak: StreakData;
  reminder: Pick<ReminderConfig, 'enabled' | 'time'>;
  prefs: ReadingPreferences;
}

export interface CloudBackupSnapshot {
  exists: boolean;
  profile: CloudProfileData | null;
  notes: Record<string, VerseNote>;
  qaHistory: AskGitaEntry[];
}

function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.floor(value)));
}

function todayDateFallback(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function sanitizeStringList(items: string[], maxSize: number): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
    if (out.length >= maxSize) break;
  }
  return out;
}

function buildValidatedProfileFields(input: CloudProfileData) {
  const journeyStartDate = DATE_KEY_REGEX.test(input.journeyStartDate)
    ? input.journeyStartDate
    : todayDateFallback();

  const streakLastReadDate =
    input.streak.lastReadDate && DATE_KEY_REGEX.test(input.streak.lastReadDate)
      ? input.streak.lastReadDate
      : '';

  const reminderTime = TIME_REGEX.test(input.reminder.time) ? input.reminder.time : '07:00';

  const theme: ReadingTheme =
    input.prefs.theme === 'night' ||
    input.prefs.theme === 'warm' ||
    input.prefs.theme === 'parchment'
      ? input.prefs.theme
      : 'parchment';

  const fontSize: FontScale =
    input.prefs.fontSize === 'sm' ||
    input.prefs.fontSize === 'md' ||
    input.prefs.fontSize === 'lg' ||
    input.prefs.fontSize === 'xl'
      ? input.prefs.fontSize
      : 'md';

  const language: LanguageMode =
    input.prefs.language === 'both' ||
    input.prefs.language === 'en' ||
    input.prefs.language === 'hi'
      ? input.prefs.language
      : 'both';

  const uiLocale: UiLocale = input.prefs.uiLocale === 'hi' ? 'hi' : 'en';

  return {
    journeyStartDate,
    bonusUnlockDays: clampInt(input.bonusUnlockDays, 0, 100),
    browseAllEnabled: Boolean(input.browseAllEnabled),
    readVerseIds: sanitizeStringList(input.readVerseIds, 701),
    bookmarks: sanitizeStringList(input.bookmarks, 701),
    streakCurrent: clampInt(input.streak.currentStreak, 0, 10000),
    streakLongest: clampInt(input.streak.longestStreak, 0, 10000),
    streakLastReadDate,
    reminderEnabled: Boolean(input.reminder.enabled),
    reminderTime,
    theme,
    fontSize,
    language,
    uiLocale,
    showTransliteration: Boolean(input.prefs.showTransliteration),
    showWordMeanings: Boolean(input.prefs.showWordMeanings),
  };
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string' && val.length > 0) {
    return val;
  }
  return new Date().toISOString();
}

export async function loadCloudBackup(uid: string): Promise<CloudBackupSnapshot> {
  const userPath = `users/${uid}`;
  let userSnap;
  try {
    userSnap = await getDoc(doc(db, 'users', uid));
  } catch (err) {
    if (isOfflineFirestoreError(err)) throw err;
    handleFirestoreError(err, OperationType.GET, userPath);
  }

  if (!userSnap.exists()) {
    return {exists: false, profile: null, notes: {}, qaHistory: []};
  }

  const raw = userSnap.data();
  const profile: CloudProfileData = {
    journeyStartDate:
      typeof raw.journeyStartDate === 'string' && DATE_KEY_REGEX.test(raw.journeyStartDate)
        ? raw.journeyStartDate
        : todayDateFallback(),
    bonusUnlockDays: clampInt(Number(raw.bonusUnlockDays ?? 0), 0, 100),
    browseAllEnabled: Boolean(raw.browseAllEnabled),
    readVerseIds: Array.isArray(raw.readVerseIds)
      ? raw.readVerseIds.filter((v): v is string => typeof v === 'string').slice(0, 701)
      : [],
    bookmarks: Array.isArray(raw.bookmarks)
      ? raw.bookmarks.filter((v): v is string => typeof v === 'string').slice(0, 701)
      : [],
    streak: {
      currentStreak: clampInt(Number(raw.streakCurrent ?? 0), 0, 10000),
      longestStreak: clampInt(Number(raw.streakLongest ?? 0), 0, 10000),
      lastReadDate:
        typeof raw.streakLastReadDate === 'string' && DATE_KEY_REGEX.test(raw.streakLastReadDate)
          ? raw.streakLastReadDate
          : null,
    },
    reminder: {
      enabled: Boolean(raw.reminderEnabled),
      time:
        typeof raw.reminderTime === 'string' && TIME_REGEX.test(raw.reminderTime)
          ? raw.reminderTime
          : '07:00',
    },
    prefs: {
      theme:
        raw.theme === 'night' || raw.theme === 'warm' || raw.theme === 'parchment'
          ? raw.theme
          : 'parchment',
      fontSize:
        raw.fontSize === 'sm' ||
        raw.fontSize === 'md' ||
        raw.fontSize === 'lg' ||
        raw.fontSize === 'xl'
          ? raw.fontSize
          : 'md',
      language:
        raw.language === 'both' || raw.language === 'en' || raw.language === 'hi'
          ? raw.language
          : 'both',
      uiLocale: raw.uiLocale === 'hi' ? 'hi' : 'en',
      showTransliteration: raw.showTransliteration !== false,
      showWordMeanings: Boolean(raw.showWordMeanings),
    },
  };

  const notesPath = `users/${uid}/notes`;
  const qaPath = `users/${uid}/qaHistory`;

  let notesSnap;
  let qaSnap;
  try {
    [notesSnap, qaSnap] = await Promise.all([
      getDocs(
        query(collection(db, 'users', uid, 'notes'), where('ownerId', '==', uid), limit(200)),
      ),
      getDocs(
        query(collection(db, 'users', uid, 'qaHistory'), where('ownerId', '==', uid), limit(30)),
      ),
    ]);
  } catch (err) {
    if (isOfflineFirestoreError(err)) throw err;
    handleFirestoreError(err, OperationType.LIST, `${notesPath} | ${qaPath}`);
  }

  const notes: Record<string, VerseNote> = {};
  notesSnap.forEach(docSnap => {
    const d = docSnap.data();
    if (typeof d.verseId === 'string' && typeof d.text === 'string' && d.text.trim()) {
      notes[d.verseId] = {
        text: d.text,
        updatedAt: toIsoString(d.updatedAt),
      };
    }
  });

  const qaHistory: AskGitaEntry[] = [];
  qaSnap.forEach(docSnap => {
    const d = docSnap.data();
    if (typeof d.question === 'string' && d.question.trim()) {
      const matchedVerses: AskGitaMatchedVerse[] = Array.isArray(d.matchedVerses)
        ? d.matchedVerses
            .filter(
              (mv): mv is AskGitaMatchedVerse =>
                Boolean(mv) &&
                typeof mv === 'object' &&
                typeof (mv as AskGitaMatchedVerse).chapter === 'number' &&
                typeof (mv as AskGitaMatchedVerse).verse === 'number',
            )
            .slice(0, 5)
            .map(mv => ({
              chapter: mv.chapter,
              verse: mv.verse,
              relevanceEn: typeof mv.relevanceEn === 'string' ? mv.relevanceEn : '',
              relevanceHi: typeof mv.relevanceHi === 'string' ? mv.relevanceHi : '',
            }))
        : [];

      qaHistory.push({
        id: docSnap.id,
        question: d.question,
        createdAt: toIsoString(d.createdAt),
        problemTitleEn: typeof d.problemTitleEn === 'string' ? d.problemTitleEn : '',
        problemTitleHi: typeof d.problemTitleHi === 'string' ? d.problemTitleHi : '',
        innerConflictConcept:
          typeof d.innerConflictConcept === 'string' ? d.innerConflictConcept : '',
        destructuredPointsEn: Array.isArray(d.destructuredPointsEn)
          ? d.destructuredPointsEn.filter((s): s is string => typeof s === 'string').slice(0, 5)
          : [],
        destructuredPointsHi: Array.isArray(d.destructuredPointsHi)
          ? d.destructuredPointsHi.filter((s): s is string => typeof s === 'string').slice(0, 5)
          : [],
        matchedVerses,
        guidanceEn: typeof d.guidanceEn === 'string' ? d.guidanceEn : '',
        guidanceHi: typeof d.guidanceHi === 'string' ? d.guidanceHi : '',
        contemplationEn: typeof d.contemplationEn === 'string' ? d.contemplationEn : '',
        contemplationHi: typeof d.contemplationHi === 'string' ? d.contemplationHi : '',
      });
    }
  });

  qaHistory.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return {exists: true, profile, notes, qaHistory: qaHistory.slice(0, 30)};
}

export async function saveCloudProfile(
  uid: string,
  input: CloudProfileData,
  profileExists: boolean,
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const fields = buildValidatedProfileFields(input);

  try {
    if (!profileExists) {
      await setDoc(ref, {
        ownerId: uid,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...fields,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    if (isOfflineFirestoreError(err)) throw err;
    handleFirestoreError(err, profileExists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function saveCloudNote(
  uid: string,
  verseId: string,
  text: string,
  noteExists: boolean,
): Promise<void> {
  if (!VERSE_ID_REGEX.test(verseId)) return;
  const noteId = verseIdToNoteDocId(verseId);
  const path = `users/${uid}/notes/${noteId}`;
  const ref = doc(db, 'users', uid, 'notes', noteId);
  const trimmed = text.trim().slice(0, 3000);

  if (!trimmed) {
    if (noteExists) {
      await deleteCloudNote(uid, verseId);
    }
    return;
  }

  try {
    if (!noteExists) {
      await setDoc(ref, {
        ownerId: uid,
        verseId,
        text: trimmed,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        text: trimmed,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    if (isOfflineFirestoreError(err)) throw err;
    handleFirestoreError(err, noteExists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteCloudNote(uid: string, verseId: string): Promise<void> {
  if (!VERSE_ID_REGEX.test(verseId)) return;
  const noteId = verseIdToNoteDocId(verseId);
  const path = `users/${uid}/notes/${noteId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'notes', noteId));
  } catch (err) {
    if (isOfflineFirestoreError(err)) throw err;
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveCloudQaEntry(uid: string, entry: AskGitaEntry): Promise<string> {
  const qaId = sanitizeFirestoreId(entry.id);
  const path = `users/${uid}/qaHistory/${qaId}`;
  const question = (entry.question || '').trim().slice(0, 650);
  if (!question) return qaId;

  const matchedVerses = (entry.matchedVerses || []).slice(0, 5).map(mv => ({
    chapter: Number(mv.chapter) || 1,
    verse: Number(mv.verse) || 1,
    relevanceEn: String(mv.relevanceEn || '').slice(0, 500),
    relevanceHi: String(mv.relevanceHi || '').slice(0, 500),
  }));

  try {
    await setDoc(doc(db, 'users', uid, 'qaHistory', qaId), {
      ownerId: uid,
      question,
      problemTitleEn: String(entry.problemTitleEn || '').slice(0, 200),
      problemTitleHi: String(entry.problemTitleHi || '').slice(0, 250),
      innerConflictConcept: String(entry.innerConflictConcept || '').slice(0, 200),
      destructuredPointsEn: (entry.destructuredPointsEn || [])
        .map(s => String(s || '').slice(0, 300))
        .slice(0, 5),
      destructuredPointsHi: (entry.destructuredPointsHi || [])
        .map(s => String(s || '').slice(0, 350))
        .slice(0, 5),
      matchedVerses,
      guidanceEn: String(entry.guidanceEn || '').slice(0, 3000),
      guidanceHi: String(entry.guidanceHi || '').slice(0, 3500),
      contemplationEn: String(entry.contemplationEn || '').slice(0, 500),
      contemplationHi: String(entry.contemplationHi || '').slice(0, 600),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    if (isOfflineFirestoreError(err)) throw err;
    handleFirestoreError(err, OperationType.CREATE, path);
  }
  return qaId;
}

export async function deleteCloudQaEntry(uid: string, entryId: string): Promise<void> {
  const qaId = sanitizeFirestoreId(entryId);
  const path = `users/${uid}/qaHistory/${qaId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'qaHistory', qaId));
  } catch (err) {
    if (isOfflineFirestoreError(err)) throw err;
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
