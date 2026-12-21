import React, {useEffect} from 'react';
import {ExternalLink, Heart, X} from 'lucide-react';
import {getStrings, HONORARY_SOURCES} from '../data/uiStrings';
import type {UiLocale} from '../types/gita';

interface SourcesModalProps {
  open: boolean;
  onClose: () => void;
  locale: UiLocale;
}

export const SourcesModal: React.FC<SourcesModalProps> = ({open, onClose, locale}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;
  const t = getStrings(locale);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50 backdrop-blur-xs md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={t.sources.title}
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full md:max-w-2xl max-h-[88dvh] flex flex-col rounded-t-3xl md:rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[var(--border-hairline)]">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <Heart className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
              <span>{t.sources.title}</span>
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 leading-relaxed">
              {t.sources.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.sources.close}
            className="min-h-[44px] min-w-[44px] -mr-2 -mt-1 flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5 divide-y divide-[var(--border-hairline)]">
          {HONORARY_SOURCES.map((source, idx) => (
            <div key={source.id} className="py-4 first:pt-1 last:pb-1 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm sm:text-base font-semibold text-[var(--text-primary)]">
                  <span className="text-xs font-normal text-[var(--text-muted)] tabular-nums mr-2">
                    0{idx + 1}.
                  </span>
                  {locale === 'hi' ? source.nameHi : source.nameEn}
                </h3>
                {source.url && (
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline break-all sm:break-normal sm:whitespace-nowrap max-w-full"
                  >
                    <span>{source.urlLabel}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                )}
              </div>
              <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
                {locale === 'hi' ? source.roleHi : source.roleEn}
              </p>
            </div>
          ))}
        </div>

        <div className="px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom,0px))] border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[var(--text-muted)]">{t.sources.githubNote}</p>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-5 py-2 rounded-lg bg-[var(--accent-primary)] text-xs font-medium text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] cursor-pointer whitespace-nowrap"
          >
            {t.sources.close}
          </button>
        </div>
      </div>
    </div>
  );
};
