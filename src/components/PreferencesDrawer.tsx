import React, {useEffect} from 'react';
import {Check, Flame, Heart, MessageSquareHeart, Moon, Sun, X} from 'lucide-react';
import {getStrings} from '../data/uiStrings';
import type {
  FontScale,
  LanguageMode,
  ReadingPreferences,
  ReadingTheme,
  UiLocale,
} from '../types/gita';
import {PWAInstallButton} from './PWAControls';

interface PreferencesDrawerProps {
  open: boolean;
  onClose: () => void;
  prefs: ReadingPreferences;
  onUpdatePrefs: (patch: Partial<ReadingPreferences>) => void;
  browseAllEnabled: boolean;
  onToggleBrowseAll: () => void;
  onOpenSources: () => void;
  onOpenFeedback: () => void;
}

const FONT_SCALES: {id: FontScale; label: string}[] = [
  {id: 'sm', label: 'Sm'},
  {id: 'md', label: 'Md'},
  {id: 'lg', label: 'Lg'},
  {id: 'xl', label: 'XL'},
];

export const PreferencesDrawer: React.FC<PreferencesDrawerProps> = ({
  open,
  onClose,
  prefs,
  onUpdatePrefs,
  browseAllEnabled,
  onToggleBrowseAll,
  onOpenSources,
  onOpenFeedback,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const t = getStrings(prefs.uiLocale);

  const themes: {id: ReadingTheme; label: string; swatch: string; ink: string}[] = [
    {id: 'parchment', label: t.prefs.themeParchment, swatch: '#FBF8F1', ink: '#1E1B18'},
    {id: 'warm', label: t.prefs.themeWarm, swatch: '#FAF2E6', ink: '#C2511B'},
    {id: 'night', label: t.prefs.themeNight, swatch: '#141311', ink: '#EDE6D6'},
  ];

  const languages: {id: LanguageMode; label: string}[] = [
    {id: 'both', label: t.prefs.langBoth},
    {id: 'en', label: t.prefs.langEnglish},
    {id: 'hi', label: t.prefs.langHindi},
  ];

  const uiLocales: {id: UiLocale; label: string}[] = [
    {id: 'en', label: 'English'},
    {id: 'hi', label: 'हिन्दी (Hindi)'},
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center md:justify-end bg-black/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={t.prefs.title}
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full md:w-[410px] md:h-full max-h-[90dvh] md:max-h-none overflow-y-auto rounded-t-3xl md:rounded-none border-t md:border-t-0 md:border-l border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom,0px))] shadow-2xl">
        <div className="w-10 h-1 rounded-full bg-[var(--border-strong)] mx-auto mb-4 md:hidden" />

        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
              {t.prefs.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.sources.close}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-6 space-y-6">
          {/* App Interface Language (English / Hindi Native) */}
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)] mb-2.5">
              {t.prefs.appLanguage}
            </p>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
              {uiLocales.map(item => {
                const active = prefs.uiLocale === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      onUpdatePrefs({
                        uiLocale: item.id,
                        language: item.id === 'hi' && prefs.language === 'en' ? 'hi' : prefs.language,
                      })
                    }
                    className={`min-h-[40px] rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Theme Selection: Parchment / Simple Warm / Night */}
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)] mb-2.5">
              {t.prefs.readingStyle}
            </p>
            <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
              {themes.map(themeItem => {
                const active = prefs.theme === themeItem.id;
                return (
                  <button
                    key={themeItem.id}
                    type="button"
                    onClick={() => onUpdatePrefs({theme: themeItem.id})}
                    className={`flex flex-col items-center justify-center gap-2 rounded-xl border px-2 py-3 sm:p-3 text-[11px] sm:text-xs font-medium text-center transition-colors cursor-pointer min-h-[76px] min-w-0 ${
                      active
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <span
                      className="w-7 h-7 rounded-full border border-black/15 flex items-center justify-center shrink-0"
                      style={{backgroundColor: themeItem.swatch, color: themeItem.ink}}
                    >
                      {themeItem.id === 'night' ? (
                        <Moon className="w-3.5 h-3.5" />
                      ) : themeItem.id === 'warm' ? (
                        <Flame className="w-3.5 h-3.5" />
                      ) : (
                        <Sun className="w-3.5 h-3.5" />
                      )}
                    </span>
                    <span className="leading-tight break-words max-w-full">{themeItem.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Shlok Translation Language Mode */}
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)] mb-2.5">
              {t.prefs.translationLang}
            </p>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
              {languages.map(lang => {
                const active = prefs.language === lang.id;
                return (
                  <button
                    key={lang.id}
                    type="button"
                    onClick={() => onUpdatePrefs({language: lang.id})}
                    className={`min-h-[40px] rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {lang.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Font Size */}
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)] mb-2.5">
              {t.prefs.textSize}
            </p>
            <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
              {FONT_SCALES.map(scale => {
                const active = prefs.fontSize === scale.id;
                return (
                  <button
                    key={scale.id}
                    type="button"
                    onClick={() => onUpdatePrefs({fontSize: scale.id})}
                    className={`min-h-[40px] rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {scale.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Verse Script Details */}
          <div className="space-y-3 pt-2 border-t border-[var(--border-hairline)]">
            <p className="text-xs font-medium text-[var(--text-muted)]">{t.prefs.studyAids}</p>

            <button
              type="button"
              onClick={() =>
                onUpdatePrefs({showTransliteration: !prefs.showTransliteration})
              }
              className="w-full flex items-center justify-between gap-4 py-2 text-left cursor-pointer min-h-[44px]"
            >
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {t.prefs.translitTitle}
                </p>
                <p className="text-xs text-[var(--text-muted)]">{t.prefs.translitDesc}</p>
              </div>
              <span
                className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                  prefs.showTransliteration
                    ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                    : 'border-[var(--border-strong)] bg-transparent'
                }`}
              >
                {prefs.showTransliteration && <Check className="w-3.5 h-3.5" />}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onUpdatePrefs({showWordMeanings: !prefs.showWordMeanings})}
              className="w-full flex items-center justify-between gap-4 py-2 text-left cursor-pointer min-h-[44px]"
            >
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {t.prefs.wordMeaningTitle}
                </p>
                <p className="text-xs text-[var(--text-muted)]">{t.prefs.wordMeaningDesc}</p>
              </div>
              <span
                className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                  prefs.showWordMeanings
                    ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                    : 'border-[var(--border-strong)] bg-transparent'
                }`}
              >
                {prefs.showWordMeanings && <Check className="w-3.5 h-3.5" />}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleBrowseAll}
              className="w-full flex items-center justify-between gap-4 py-2 text-left cursor-pointer min-h-[44px]"
            >
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {t.prefs.browseAllTitle}
                </p>
                <p className="text-xs text-[var(--text-muted)]">{t.prefs.browseAllDesc}</p>
              </div>
              <span
                className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                  browseAllEnabled
                    ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                    : 'border-[var(--border-strong)] bg-transparent'
                }`}
              >
                {browseAllEnabled && <Check className="w-3.5 h-3.5" />}
              </span>
            </button>
          </div>

          <div className="pt-4 border-t border-[var(--border-hairline)] flex flex-col gap-3">
            <PWAInstallButton locale={prefs.uiLocale} />
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFeedback();
              }}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors cursor-pointer"
            >
              <MessageSquareHeart className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>{t.prefs.feedbackLink}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSources();
              }}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
            >
              <Heart className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>{t.prefs.sourcesLink}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
