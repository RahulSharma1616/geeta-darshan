import React, {useState} from 'react';
import {CheckCircle2, Cloud, CloudOff, Loader2, LogOut, RefreshCw} from 'lucide-react';
import {getStrings} from '../data/uiStrings';
import type {CloudBackupController} from '../hooks/useGitaStore';
import type {UiLocale} from '../types/gita';

interface CloudBackupCardProps {
  cloudBackup: CloudBackupController;
  locale: UiLocale;
  compact?: boolean;
}

export const CloudBackupCard: React.FC<CloudBackupCardProps> = ({
  cloudBackup,
  locale,
  compact = false,
}) => {
  const [signingIn, setSigningIn] = useState(false);
  const t = getStrings(locale);

  const handleSignIn = async () => {
    setSigningIn(true);
    try {
      await cloudBackup.signIn();
    } finally {
      setSigningIn(false);
    }
  };

  const statusText =
    cloudBackup.status === 'restoring'
      ? t.cloudBackup.statusRestoring
      : cloudBackup.status === 'saving'
        ? t.cloudBackup.statusSaving
        : cloudBackup.status === 'offline'
          ? t.cloudBackup.statusOffline
          : cloudBackup.status === 'error'
            ? cloudBackup.errorMessage || t.cloudBackup.statusError
            : t.cloudBackup.statusSynced;

  const isBusy =
    signingIn || cloudBackup.status === 'restoring' || cloudBackup.status === 'saving';

  return (
    <div
      className={`rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] ${
        compact ? 'p-4 space-y-3' : 'p-5 sm:p-6 space-y-4'
      }`}
    >
      <div className="flex items-start gap-2.5">
        <Cloud className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            {t.cloudBackup.title}
          </h3>
          {!cloudBackup.user && (
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed mt-1">
              {t.cloudBackup.signedOutDesc}
            </p>
          )}
        </div>
      </div>

      {!cloudBackup.user ? (
        <div className="space-y-2">
          <button
            type="button"
            onClick={handleSignIn}
            disabled={isBusy}
            className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-medium text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {signingIn ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Cloud className="w-4 h-4" />
            )}
            <span>{t.cloudBackup.signInCta}</span>
          </button>
          {cloudBackup.errorMessage && (
            <p role="alert" className="text-xs text-[var(--accent-primary)] leading-relaxed">
              {cloudBackup.errorMessage}
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2.5">
            {cloudBackup.user.photoURL ? (
              <img
                src={cloudBackup.user.photoURL}
                alt={cloudBackup.user.displayName || 'Account avatar'}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover shrink-0 border border-[var(--border-hairline)]"
              />
            ) : (
              <span className="w-8 h-8 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] text-xs font-semibold flex items-center justify-center shrink-0">
                {(cloudBackup.user.displayName || cloudBackup.user.email || 'G')
                  .charAt(0)
                  .toUpperCase()}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                {cloudBackup.user.displayName || t.cloudBackup.signedInLabel}
              </p>
              {cloudBackup.user.email && (
                <p className="text-[11px] text-[var(--text-muted)] truncate">
                  {cloudBackup.user.email}
                </p>
              )}
            </div>
          </div>

          <p className="text-xs text-[var(--text-secondary)] flex items-start gap-1.5 leading-relaxed">
            {isBusy ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent-primary)] shrink-0 mt-0.5" />
            ) : cloudBackup.status === 'offline' ? (
              <CloudOff className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-indigo)] shrink-0 mt-0.5" />
            )}
            <span>{statusText}</span>
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void cloudBackup.syncNow()}
              disabled={isBusy}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
              <span>{t.cloudBackup.syncNow}</span>
            </button>

            <button
              type="button"
              onClick={() => void cloudBackup.signOut()}
              disabled={isBusy}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-transparent px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t.cloudBackup.signOut}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
