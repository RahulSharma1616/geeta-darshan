import React, {useEffect, useState} from 'react';
import {CheckCircle2, Heart, Loader2, Send, Share2, Star, WifiOff, X} from 'lucide-react';
import {getStrings} from '../data/uiStrings';
import {useOnlineStatus} from '../hooks/usePWAInstall';
import type {UiLocale} from '../types/gita';

type FeedbackCategory = 'appreciation' | 'suggestion' | 'bug';

interface FeedbackModalProps {
  open: boolean;
  onClose: () => void;
  locale: UiLocale;
}

const CLIENT_ID_KEY = 'geeta-darshan:client-id';
const MAX_MESSAGE_CHARS = 1200;
const MAX_NAME_CHARS = 80;

function getAnonymousClientId(): string {
  if (typeof window === 'undefined') return 'server';
  try {
    const existing = window.localStorage.getItem(CLIENT_ID_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
      return existing;
    }
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '')
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
    window.localStorage.setItem(CLIENT_ID_KEY, generated);
    return generated;
  } catch {
    return 'anonymous';
  }
}

export const FeedbackModal: React.FC<FeedbackModalProps> = ({open, onClose, locale}) => {
  const isOnline = useOnlineStatus();
  const t = getStrings(locale);
  const isHi = locale === 'hi';

  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [category, setCategory] = useState<FeedbackCategory>('appreciation');
  const [message, setMessage] = useState('');
  const [senderName, setSenderName] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const displayedRating = hoverRating || rating;

  const resetForm = () => {
    setSubmitted(false);
    setMessage('');
    setError(null);
    setShareNote(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (rating < 1 || rating > 5) {
      setError(t.feedback.ratingError);
      return;
    }

    const trimmedMsg = message.trim();
    if (trimmedMsg.length < 6) {
      setError(t.feedback.shortError);
      return;
    }

    if (!isOnline) {
      setError(t.feedback.offlineError);
      return;
    }

    setIsSubmitting(true);
    const apiController = new AbortController();
    const apiTimer = window.setTimeout(() => apiController.abort(), 15_000);

    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        signal: apiController.signal,
        headers: {
          'Content-Type': 'application/json',
          'X-Geeta-Client-Id': getAnonymousClientId(),
        },
        body: JSON.stringify({
          rating,
          category,
          message: trimmedMsg.slice(0, MAX_MESSAGE_CHARS),
          senderName: senderName.trim().slice(0, MAX_NAME_CHARS),
          locale,
          website: honeypot,
        }),
      });

      window.clearTimeout(apiTimer);

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 429) {
          setError(t.feedback.rateLimitError);
        } else {
          setError(data?.error || t.feedback.sendError);
        }
        return;
      }

      // Post native FormData directly to FormSubmit without aborting slow SMTP replies.
      // FormSubmit's free server often takes 30-90s to respond even after queueing the email,
      // so if the request is still in-flight after 6s we confirm cleanly and let it finish.
      if (
        data?.delivery === 'formsubmit' &&
        typeof data?.endpoint === 'string' &&
        data.endpoint.startsWith('https://formsubmit.co/ajax/') &&
        data?.fields &&
        typeof data.fields === 'object'
      ) {
        const formData = new FormData();
        for (const [k, v] of Object.entries(data.fields as Record<string, unknown>)) {
          if (typeof v === 'string') {
            formData.append(k, v);
          }
        }

        type RelayOutcome = 'ok' | 'error' | 'pending';
        const relayPromise: Promise<RelayOutcome> = fetch(data.endpoint, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
          },
          body: formData,
        })
          .then(async relayRes => {
            const relayData = (await relayRes.json().catch(() => ({}))) as {
              success?: boolean | string;
              message?: string;
            };
            const relayOk =
              relayRes.ok && (relayData.success === true || relayData.success === 'true');
            const isActivation =
              typeof relayData.message === 'string' &&
              relayData.message.toLowerCase().includes('activation');
            if (relayOk || isActivation || relayRes.status === 524 || relayRes.status === 504) {
              return 'ok' as const;
            }
            return 'error' as const;
          })
          .catch(() => 'error' as const);

        let settleTimer: number | null = null;
        const settlePromise = new Promise<RelayOutcome>(resolve => {
          settleTimer = window.setTimeout(() => resolve('pending'), 1_000);
        });

        const outcome = await Promise.race([relayPromise, settlePromise]);
        if (settleTimer !== null) {
          window.clearTimeout(settleTimer);
        }

        if (outcome === 'error') {
          setError(t.feedback.sendError);
          return;
        }
      }

      setSubmitted(true);
      setMessage('');
    } catch {
      setError(t.feedback.sendError);
    } finally {
      window.clearTimeout(apiTimer);
      setIsSubmitting(false);
    }
  };

  const handleShareApp = async () => {
    const url = typeof window !== 'undefined' ? window.location.origin : '';
    const shareMessage = isHi
      ? 'श्रीमद्भगवद्गीता के सभी 18 अध्याय, संस्कृत सस्वर पाठ और शांत दैनिक अध्ययन के लिए गीता दर्शन देखें:'
      : 'Read all 18 chapters of the Shrimad Bhagavad Geeta with authentic Sanskrit chanting and daily 10-shlok study on Geeta Darshan:';

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: t.brand,
          text: shareMessage,
          url,
        });
        return;
      } catch {
        // User cancelled or share unavailable — fall back to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(`${shareMessage}\n${url}`);
      setShareNote(t.feedback.shareCopied);
    } catch {
      // Ignore clipboard failures
    }
  };

  const categories: {id: FeedbackCategory; label: string}[] = [
    {id: 'appreciation', label: t.feedback.catAppreciation},
    {id: 'suggestion', label: t.feedback.catSuggestion},
    {id: 'bug', label: t.feedback.catBug},
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.feedback.title}
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 sm:py-5 border-b border-[var(--border-hairline)]">
          <div className="min-w-0">
            <h2
              className={`${
                isHi ? 'font-devanagari text-xl sm:text-2xl' : 'font-display text-2xl'
              } font-semibold text-[var(--text-primary)] flex items-center gap-2`}
            >
              <Heart className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
              <span>{t.feedback.title}</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.sources.close}
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto px-5 sm:px-6 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom,0px))]">
          {submitted ? (
            <div className="py-5 text-center space-y-5">
              <div className="w-12 h-12 mx-auto rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h3
                  className={`${
                    isHi ? 'font-devanagari text-xl' : 'font-display text-2xl'
                  } font-semibold text-[var(--text-primary)]`}
                >
                  {t.feedback.thankYouTitle}
                </h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed max-w-md mx-auto">
                  {t.feedback.thankYouDesc}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleShareApp}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-medium text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] transition-colors cursor-pointer"
                >
                  <Share2 className="w-4 h-4 shrink-0" />
                  <span>{t.feedback.shareAppCta}</span>
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="min-h-[44px] inline-flex items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                >
                  {t.feedback.sendAnother}
                </button>
              </div>

              {shareNote && (
                <p role="status" className="text-xs font-medium text-[var(--accent-primary)]">
                  {shareNote}
                </p>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Hidden anti-spam honeypot field */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="feedback-website-field">Website</label>
                <input
                  id="feedback-website-field"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={e => setHoneypot(e.target.value)}
                />
              </div>

              {/* 1–5 Star Rating */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-[var(--text-muted)]">
                    {t.feedback.ratingLabel}
                  </span>
                  <span className="text-xs font-medium text-[var(--accent-primary)]">
                    {t.feedback.ratingWords[displayedRating]}
                  </span>
                </div>
                <div
                  role="radiogroup"
                  aria-label={t.feedback.ratingLabel}
                  className="flex items-center gap-1.5"
                  onMouseLeave={() => setHoverRating(0)}
                >
                  {[1, 2, 3, 4, 5].map(star => {
                    const active = star <= displayedRating;
                    return (
                      <button
                        key={star}
                        type="button"
                        role="radio"
                        aria-checked={rating === star}
                        aria-label={`${star} / 5 — ${t.feedback.ratingWords[star]}`}
                        onMouseEnter={() => setHoverRating(star)}
                        onClick={() => setRating(star)}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] transition-colors cursor-pointer"
                      >
                        <Star
                          className={`w-5 h-5 transition-colors ${
                            active
                              ? 'text-[var(--accent-primary)] fill-[var(--accent-primary)]'
                              : 'text-[var(--text-muted)]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Category Switch */}
              <div className="space-y-2">
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  {t.feedback.categoryLabel}
                </span>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
                  {categories.map(item => {
                    const active = category === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setCategory(item.id)}
                        className={`min-h-[38px] rounded-lg text-xs font-medium px-2 transition-colors cursor-pointer ${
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

              {/* Message */}
              <div className="space-y-1.5">
                <label
                  htmlFor="feedback-message-input"
                  className="block text-xs font-medium text-[var(--text-muted)]"
                >
                  {t.feedback.messageLabel}
                </label>
                <div className="relative">
                  <textarea
                    id="feedback-message-input"
                    rows={4}
                    maxLength={MAX_MESSAGE_CHARS}
                    value={message}
                    onChange={e => setMessage(e.target.value)}
                    placeholder={t.feedback.messagePlaceholder}
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                  {message.length >= 900 && (
                    <span className="absolute bottom-2.5 right-3 text-[11px] tabular-nums text-[var(--text-muted)]">
                      {message.length}/{MAX_MESSAGE_CHARS}
                    </span>
                  )}
                </div>
              </div>

              {/* Optional Name */}
              <div className="space-y-1.5">
                <label
                  htmlFor="feedback-name-input"
                  className="block text-xs font-medium text-[var(--text-muted)]"
                >
                  {t.feedback.nameLabel}
                </label>
                <input
                  id="feedback-name-input"
                  type="text"
                  maxLength={MAX_NAME_CHARS}
                  value={senderName}
                  onChange={e => setSenderName(e.target.value)}
                  placeholder={t.feedback.namePlaceholder}
                  className="w-full min-h-[42px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>

              {error && (
                <p role="alert" className="text-xs font-medium text-[var(--accent-primary)]">
                  {error}
                </p>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
                {!isOnline && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                    <WifiOff className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                    <span>{t.feedback.offlineError}</span>
                  </span>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto sm:ml-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-medium text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                      <span>{t.feedback.submitting}</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 shrink-0" />
                      <span>{t.feedback.submit}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
