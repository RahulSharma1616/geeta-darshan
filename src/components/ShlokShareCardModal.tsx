import React, {useEffect, useState} from 'react';
import {Check, Download, Flame, Loader2, MessageCircle, Moon, Share2, Sun, X} from 'lucide-react';
import {getStrings} from '../data/uiStrings';
import type {GitaChapter, GitaVerse, ReadingPreferences, ReadingTheme} from '../types/gita';
import {renderShlokCard, type RenderedShlokCard} from '../utils/shlokCard';

interface ShlokShareCardModalProps {
  open: boolean;
  onClose: () => void;
  verse: GitaVerse;
  chapter?: GitaChapter;
  prefs: ReadingPreferences;
  shareText: string;
  whatsappHref: string;
}

export const ShlokShareCardModal: React.FC<ShlokShareCardModalProps> = ({
  open,
  onClose,
  verse,
  chapter,
  prefs,
  shareText,
  whatsappHref,
}) => {
  const [cardTheme, setCardTheme] = useState<ReadingTheme>(prefs.theme);
  const [card, setCard] = useState<RenderedShlokCard | null>(null);
  const [isRendering, setIsRendering] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [desktopHint, setDesktopHint] = useState(false);

  const t = getStrings(prefs.uiLocale);

  useEffect(() => {
    if (open) {
      setCardTheme(prefs.theme);
      setSavedToast(false);
      setDesktopHint(false);
    }
  }, [open, prefs.theme, verse.id]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setIsRendering(true);

    renderShlokCard(verse, chapter, {
      theme: cardTheme,
      language: prefs.language,
      uiLocale: prefs.uiLocale,
    })
      .then(rendered => {
        if (active) setCard(rendered);
      })
      .catch(() => {
        if (active) setCard(null);
      })
      .finally(() => {
        if (active) setIsRendering(false);
      });

    return () => {
      active = false;
    };
  }, [open, verse, chapter, cardTheme, prefs.language, prefs.uiLocale]);

  if (!open) return null;

  const triggerDownload = (rendered: RenderedShlokCard) => {
    const url = URL.createObjectURL(rendered.blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = rendered.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2400);
  };

  const appUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const politeCaption = t.reader.shareCardCaption(verse.chapter, verse.verse, appUrl);

  const copyPoliteCaption = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(politeCaption);
      }
    } catch {
      // Ignore clipboard restrictions if blocked
    }
  };

  const handleShareCard = async () => {
    if (!card) return;
    const file = new File([card.blob], card.filename, {type: 'image/png'});
    const nav = navigator as Navigator & {
      canShare?: (data: {files?: File[]}) => boolean;
      share?: (data: {files?: File[]; title?: string; text?: string}) => Promise<void>;
    };

    if (typeof nav.share === 'function' && typeof nav.canShare === 'function') {
      try {
        if (nav.canShare({files: [file]})) {
          await nav.share({
            files: [file],
            title: t.reader.shareTitle(verse.chapter, verse.verse),
            text: politeCaption,
          });
          return;
        }
      } catch (err) {
        if ((err as {name?: string})?.name === 'AbortError') {
          return;
        }
      }
    }

    // Fallback on desktop / browsers without native image file share:
    // Save the PNG card and copy the polite caption + app link for quick pasting in WhatsApp.
    triggerDownload(card);
    await copyPoliteCaption();
    setDesktopHint(true);
  };

  const themeChoices: {id: ReadingTheme; label: string; icon: React.ComponentType<{className?: string}>}[] = [
    {id: 'parchment', label: t.prefs.themeParchment, icon: Sun},
    {id: 'warm', label: t.prefs.themeWarm, icon: Flame},
    {id: 'night', label: t.prefs.themeNight, icon: Moon},
  ];

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={t.reader.shareCardTitle}
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-md max-h-[94dvh] flex flex-col rounded-t-3xl sm:rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--border-hairline)] shrink-0">
          <div className="min-w-0">
            <h3 className="font-display text-xl font-semibold text-[var(--text-primary)] truncate">
              {t.reader.shareCardTitle}
            </h3>
            <p className="text-xs text-[var(--text-muted)] truncate mt-0.5">
              {t.reader.shareCardSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.sources.close}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Card Preview & Style Selector */}
        <div className="overflow-y-auto px-5 py-5 space-y-4 flex-1">
          <div className="mx-auto w-full max-w-[300px] aspect-[4/5] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden flex items-center justify-center shadow-sm">
            {isRendering || !card ? (
              <div className="flex flex-col items-center gap-2 text-xs text-[var(--text-muted)] px-4 text-center">
                <Loader2 className="w-5 h-5 animate-spin text-[var(--accent-primary)]" />
                <span>{t.reader.generatingCard}</span>
              </div>
            ) : (
              <img
                src={card.dataUrl}
                alt={t.reader.shareTitle(verse.chapter, verse.verse)}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain block"
              />
            )}
          </div>

          {/* Card Theme Picker */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-[var(--text-muted)] text-center">
              {t.reader.shareCardStyle}
            </p>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
              {themeChoices.map(choice => {
                const Icon = choice.icon;
                const active = cardTheme === choice.id;
                return (
                  <button
                    key={choice.id}
                    type="button"
                    onClick={() => setCardTheme(choice.id)}
                    className={`min-h-[40px] min-w-0 px-1.5 inline-flex items-center justify-center gap-1 rounded-lg text-[11px] sm:text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{choice.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {desktopHint && (
            <p
              role="status"
              className="text-xs text-[var(--text-secondary)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg px-3.5 py-2.5 leading-relaxed text-center"
            >
              {t.reader.shareCardDesktopHint}
            </p>
          )}
        </div>

        {/* Clean, Symmetrically Aligned Action Footer */}
        <div className="px-5 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom,0px))] border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2.5 shrink-0">
          <button
            type="button"
            onClick={() => void handleShareCard()}
            disabled={!card || isRendering}
            className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-medium text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Share2 className="w-4 h-4 shrink-0" />
            <span>{t.reader.shareCardPrimary}</span>
          </button>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => card && triggerDownload(card)}
              disabled={!card || isRendering}
              className="min-h-[44px] w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {savedToast ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[var(--accent-indigo)] shrink-0" />
                  <span className="text-[var(--accent-indigo)]">{t.reader.shareCardDownloaded}</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                  <span>{t.reader.shareCardDownload}</span>
                </>
              )}
            </button>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${t.reader.shareCardTextWhatsApp} — ${shareText.slice(0, 40)}`}
              className="min-h-[44px] w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#25D366] shrink-0" />
              <span>{t.reader.shareCardTextWhatsApp}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
