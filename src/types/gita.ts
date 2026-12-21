export interface GitaChapter {
  chapter_number: number;
  name: string;
  name_transliterated: string;
  name_meaning: string;
  name_translation: string;
  verses_count: number;
  chapter_summary: string;
  chapter_summary_hindi: string;
}

export interface GitaVerse {
  index: number;
  id: string; // e.g. "2.47"
  chapter: number;
  verse: number;
  sanskrit: string;
  transliteration: string;
  word_meanings: string;
  english: string;
  hindi: string;
  audioUrl: string;
}

export interface GitaDataset {
  meta: {
    totalChapters: number;
    totalVerses: number;
    englishTranslator: string;
    hindiTranslator: string;
    audioAttribution: string;
  };
  chapters: GitaChapter[];
  verses: GitaVerse[];
}

export type ReadingTheme = 'parchment' | 'warm' | 'night';
export type FontScale = 'sm' | 'md' | 'lg' | 'xl';
export type LanguageMode = 'both' | 'en' | 'hi';
export type UiLocale = 'en' | 'hi';
export type AppTab = 'today' | 'chapters' | 'ask' | 'explore' | 'saved';

export interface ReadingPreferences {
  theme: ReadingTheme;
  fontSize: FontScale;
  language: LanguageMode;
  uiLocale: UiLocale;
  showTransliteration: boolean;
  showWordMeanings: boolean;
}

export interface VerseNote {
  text: string;
  updatedAt: string;
}

export interface AskGitaMatchedVerse {
  chapter: number;
  verse: number;
  relevanceEn: string;
  relevanceHi: string;
}

export interface AskGitaEntry {
  id: string;
  question: string;
  createdAt: string;
  problemTitleEn: string;
  problemTitleHi: string;
  innerConflictConcept: string;
  destructuredPointsEn: string[];
  destructuredPointsHi: string[];
  matchedVerses: AskGitaMatchedVerse[];
  guidanceEn: string;
  guidanceHi: string;
  contemplationEn: string;
  contemplationHi: string;
}

export interface ReminderConfig {
  enabled: boolean;
  time: string; // "07:00"
  lastNotifiedDate: string | null;
}

export interface StreakData {
  currentStreak: number;
  longestStreak: number;
  lastReadDate: string | null;
}

export interface MoodTopic {
  id: string;
  titleEn: string;
  titleHi: string;
  sanskritTerm: string;
  descriptionEn: string;
  descriptionHi: string;
  verseIds: string[];
}
