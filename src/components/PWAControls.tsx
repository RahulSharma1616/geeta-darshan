import React, {useEffect, useState} from 'react';
import {createPortal} from 'react-dom';
import {Check, Download, PlusSquare, Share, WifiOff, X} from 'lucide-react';
import {getStrings} from '../data/uiStrings';
import {useOnlineStatus, usePWAInstall} from '../hooks/usePWAInstall';
import type {UiLocale} from '../types/gita';

interface InstallGuideModalProps {
  open: boolean;
  onClose: () => void;
  isIOS: boolean;
  isAndroid: boolean;
  isInIframe: boolean;
  locale: UiLocale;
}

const InstallGuideModal: React.FC<InstallGuideModalProps> = ({
  open,
  onClose,
  isIOS,
  isAndroid,
  isInIframe,
  locale,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;
  const t = getStrings(locale);
  const isHi = locale === 'hi';
  const showIosGuide = !isInIframe && isIOS;

  const title = isInIframe
    ? t.offline.iframeTitle
    : isIOS
      ? t.offline.iosTitle
      : t.offline.androidGuideTitle;

  const steps: {text: string; icon?: React.ReactNode}[] = isInIframe
    ? [{text: t.offline.iframeStep1}, {text: t.offline.iframeStep2}]
    : isIOS
      ? [
          {
            text: t.offline.iosStep1,
            icon: <Share className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />,
          },
          {
            text: t.offline.iosStep2,
            icon: <PlusSquare className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />,
          },
          {
            text: t.offline.iosStep3,
            icon: <Check className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />,
          },
        ]
      : isAndroid
        ? [
            {text: t.offline.androidStep1},
            {text: t.offline.androidStep2},
            {text: t.offline.androidStep3},
          ]
        : [
            {text: t.offline.desktopStep1},
            {text: t.offline.desktopStep2},
            {text: t.offline.desktopStep3},
          ];

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 backdrop-blur-xs px-4 pt-[max(1rem,env(safe-area-inset-top,0px))] pb-[max(1rem,env(safe-area-inset-bottom,0px))]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={e => {
        e.stopPropagation();
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md max-h-[85dvh] overflow-y-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 sm:p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/app-icon.png"
              alt="Geeta Darshan icon"
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-xl object-cover shrink-0 shadow-xs"
            />
            <h3
              className={`${
                isHi ? 'font-devanagari text-xl' : 'font-display text-2xl'
              } font-semibold text-[var(--text-primary)] leading-snug`}
            >
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.sources.close}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {showIosGuide && (
          <p className="mt-3 text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
            {t.offline.iosSubtitle}
          </p>
        )}

        <ol className="mt-4 space-y-2.5">
          {steps.map((step, idx) => (
            <li
              key={idx}
              className="flex items-start gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-3"
            >
              <span className="mt-0.5 w-6 h-6 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] text-xs font-semibold tabular-nums flex items-center justify-center shrink-0">
                {idx + 1}
              </span>
              <span className="flex-1 text-sm leading-relaxed text-[var(--text-primary)]">
                {step.text}
              </span>
              {step.icon && (
                <span className="mt-0.5 w-7 h-7 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-hairline)] flex items-center justify-center shrink-0">
                  {step.icon}
                </span>
              )}
            </li>
          ))}
        </ol>

        {showIosGuide && (
          <p className="mt-3.5 text-xs leading-relaxed text-[var(--text-muted)]">
            {t.offline.iosTip}
          </p>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full min-h-[44px] rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-medium text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] transition-colors cursor-pointer"
        >
          {t.offline.gotIt}
        </button>
      </div>
    </div>,
    document.body,
  );
};

interface PWAInstallButtonProps {
  compact?: boolean;
  locale?: UiLocale;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  locale = 'en',
}) => {
  const {isInstallable, isInstalled, isIOS, isAndroid, isInIframe, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const t = getStrings(locale);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    const outcome = await install();
    if (outcome === 'unavailable') {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[42px] ${
          compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2.5 text-sm'
        } bg-[var(--accent-primary)] text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]`}
      >
        {isIOS && !isInstallable ? (
          <Share className="w-4 h-4 shrink-0" />
        ) : (
          <Download className="w-4 h-4 shrink-0" />
        )}
        <span>{t.offline.installPromptCta}</span>
      </button>

      <InstallGuideModal
        open={showGuide}
        onClose={() => setShowGuide(false)}
        isIOS={isIOS}
        isAndroid={isAndroid}
        isInIframe={isInIframe}
        locale={locale}
      />
    </>
  );
};

export const PWAInstallBanner: React.FC<{locale?: UiLocale}> = ({locale = 'en'}) => {
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isAndroid,
    isInIframe,
    isDismissed,
    install,
    dismissBanner,
  } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const t = getStrings(locale);

  // Hide automatically when running as an installed app or dismissed
  if (isInstalled || isDismissed) {
    return null;
  }

  const handleDirectInstall = async () => {
    const outcome = await install();
    if (outcome === 'unavailable') {
      setShowGuide(true);
    }
  };

  return (
    <>
      <div
        role="region"
        aria-label={t.offline.installPromptTitle}
        className="mb-6 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-3.5 sm:px-5 sm:py-4 shadow-xs"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <img
              src="/app-icon.png"
              alt="Geeta Darshan app icon"
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-xl object-cover shrink-0 shadow-xs mt-0.5 sm:mt-0"
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[var(--text-primary)] leading-snug">
                {t.offline.installPromptTitle}
              </p>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                {t.offline.installPromptDesc}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDirectInstall}
              className="flex-1 sm:flex-none min-h-[40px] inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-medium text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] transition-colors whitespace-nowrap cursor-pointer"
            >
              {isIOS && !isInstallable ? (
                <Share className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Download className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{t.offline.installPromptCta}</span>
            </button>
            <button
              type="button"
              onClick={dismissBanner}
              aria-label={t.offline.dismissPrompt}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <InstallGuideModal
        open={showGuide}
        onClose={() => setShowGuide(false)}
        isIOS={isIOS}
        isAndroid={isAndroid}
        isInIframe={isInIframe}
        locale={locale}
      />
    </>
  );
};

export const OfflineIndicator: React.FC<{locale?: UiLocale}> = ({locale = 'en'}) => {
  const isOnline = useOnlineStatus();
  const t = getStrings(locale);

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] md:bottom-5 left-4 right-4 md:right-auto md:max-w-md z-40 flex items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs font-medium text-[var(--text-primary)] shadow-md"
    >
      <WifiOff className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
      <span className="leading-snug">{t.offline.banner}</span>
    </div>
  );
};
