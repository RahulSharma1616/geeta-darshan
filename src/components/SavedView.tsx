import React, {useState} from 'react';
import {
  Bell,
  Bookmark,
  CalendarPlus,
  ChevronRight,
  ExternalLink,
  Heart,
  MessageSquareHeart,
  NotebookPen,
  Trash2,
} from 'lucide-react';
import {getStrings, HONORARY_SOURCES} from '../data/uiStrings';
import {showGeetaReminderNotification} from '../lib/notifications';
import type {
  AskGitaEntry,
  GitaVerse,
  ReadingPreferences,
  ReminderConfig,
  StreakData,
  VerseNote,
} from '../types/gita';

type SavedSubTab = 'bookmarks' | 'notes' | 'qa' | 'reminders' | 'sources';

interface SavedViewProps {
  versesById: Map<string, GitaVerse>;
  bookmarks: string[];
  notes: Record<string, VerseNote>;
  qaHistory: AskGitaEntry[];
  reminder: ReminderConfig;
  streak: StreakData;
  readCount: number;
  totalVerses: number;
  journeyDay?: number;
  previewVerse?: GitaVerse | null;
  prefs: ReadingPreferences;
  onOpenVerse: (verse: GitaVerse) => void;
  onToggleBookmark: (verseId: string) => void;
  onDeleteNote: (verseId: string) => void;
  onDeleteQaEntry: (id: string) => void;
  onUpdateReminder: (patch: Partial<ReminderConfig>) => void;
  onGoToToday?: () => void;
  onGoToAskGita: () => void;
  onOpenFeedback: () => void;
}

function getNextReminderDates(timeStr: string): {start: Date; end: Date} {
  const [hourStr, minStr] = timeStr.split(':');
  const parsedHour = Number(hourStr);
  const parsedMin = Number(minStr);
  const startHour = Number.isFinite(parsedHour) ? parsedHour : 7;
  const startMin = Number.isFinite(parsedMin) ? parsedMin : 0;

  const now = new Date();
  const start = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    startHour,
    startMin,
    0,
  );
  const end = new Date(start.getTime() + 15 * 60 * 1000);
  return {start, end};
}

function formatCalendarLocalStamp(dt: Date): string {
  const y = dt.getFullYear();
  const mo = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  return `${y}${mo}${d}T${hh}${mm}00`;
}

function getSafeAppTodayUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    const parsed = new URL(window.location.origin);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return `${parsed.origin}/?tab=today`;
    }
  } catch {
    // Ignore invalid URL
  }
  return '';
}

function buildGoogleCalendarUrl(timeStr: string, isHi: boolean): string {
  const {start, end} = getNextReminderDates(timeStr);
  const dates = `${formatCalendarLocalStamp(start)}/${formatCalendarLocalStamp(end)}`;
  const appUrl = getSafeAppTodayUrl();
  const title = isHi
    ? 'गीता दर्शन — आज के १० भगवद्गीता श्लोक'
    : 'Geeta Darshan — Today’s 10 Bhagavad Geeta Shloks';
  const details = isHi
    ? `आज के १० भगवद्गीता श्लोक पढ़ने और संस्कृत सस्वर पाठ सुनने के लिए कुछ शांत मिनट निकालें।${appUrl ? `\n\nखोलें: ${appUrl}` : ''}`
    : `Take a few peaceful minutes for today’s 10 Bhagavad Geeta shloks, Sanskrit chanting, and quiet reflection.${appUrl ? `\n\nOpen Geeta Darshan: ${appUrl}` : ''}`;

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates,
    recur: 'RRULE:FREQ=DAILY',
    details,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function downloadDailyCalendarIcs(timeStr: string, isHi: boolean) {
  const {start, end} = getNextReminderDates(timeStr);
  const appUrl = getSafeAppTodayUrl();
  const summary = isHi
    ? 'गीता दर्शन — आज के १० भगवद्गीता श्लोक'
    : 'Geeta Darshan — Today’s 10 Bhagavad Geeta Shloks';
  const description = isHi
    ? `आज के १० भगवद्गीता श्लोक पढ़ने और संस्कृत सस्वर पाठ सुनने के लिए गीता दर्शन खोलें।${appUrl ? ` ${appUrl}` : ''}`
    : `Open Geeta Darshan for your daily 10 unlocked Bhagavad Geeta shloks, Sanskrit chanting, and quiet reflection.${appUrl ? ` ${appUrl}` : ''}`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Geeta Darshan//Daily Shlok Reminder//EN',
    'BEGIN:VEVENT',
    `UID:geeta-darshan-daily-${Date.now()}@geetadarshan.local`,
    `DTSTART:${formatCalendarLocalStamp(start)}`,
    `DTEND:${formatCalendarLocalStamp(end)}`,
    'RRULE:FREQ=DAILY',
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    ...(appUrl ? [`URL:${appUrl}`] : []),
    'BEGIN:VALARM',
    'TRIGGER:-PT0M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${summary}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([lines.join('\r\n')], {type: 'text/calendar;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'geeta-darshan-daily-reminder.ics';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const SavedView: React.FC<SavedViewProps> = ({
  versesById,
  bookmarks,
  notes,
  qaHistory,
  reminder,
  streak,
  readCount,
  totalVerses,
  journeyDay,
  previewVerse,
  prefs,
  onOpenVerse,
  onToggleBookmark,
  onDeleteNote,
  onDeleteQaEntry,
  onUpdateReminder,
  onGoToToday,
  onGoToAskGita,
  onOpenFeedback,
}) => {
  const [subTab, setSubTab] = useState<SavedSubTab>('bookmarks');
  const [notifyStatus, setNotifyStatus] = useState<string | null>(null);
  const t = getStrings(prefs.uiLocale);
  const isHiUi = prefs.uiLocale === 'hi';

  const bookmarkedVerses = bookmarks
    .map(id => versesById.get(id))
    .filter((v): v is GitaVerse => Boolean(v));

  const noteEntries = Object.entries(notes)
    .map(([id, note]) => ({verse: versesById.get(id), note}))
    .filter((item): item is {verse: GitaVerse; note: VerseNote} => Boolean(item.verse))
    .sort((a, b) => b.note.updatedAt.localeCompare(a.note.updatedAt));

  const handleEnableNotifications = async () => {
    if (typeof Notification === 'undefined') {
      setNotifyStatus(
        isHiUi
          ? 'इस डिवाइस पर सीधी सूचना उपलब्ध नहीं है। आप नीचे दिए बटन से इसे अपने फ़ोन कैलेंडर में जोड़ सकते हैं।'
          : 'Direct reminders are not available on this browser—you can add the daily reminder to your phone calendar below.',
      );
      return;
    }

    if (reminder.enabled) {
      onUpdateReminder({enabled: false});
      setNotifyStatus(isHiUi ? 'दैनिक रिमाइंडर रोक दिया गया है।' : 'Your daily reminder has been paused.');
      return;
    }

    try {
      const result = await Notification.requestPermission();
      if (result === 'granted') {
        onUpdateReminder({enabled: true});
        setNotifyStatus(
          isHiUi
            ? `${reminder.time} के लिए आपका दैनिक रिमाइंडर चालू हो गया है।`
            : `Your daily reminder is set for ${reminder.time}.`,
        );
      } else {
        setNotifyStatus(
          isHiUi
            ? 'रिमाइंडर की अनुमति नहीं मिली। आप इसे नीचे दिए बटन से अपने फ़ोन कैलेंडर में जोड़ सकते हैं।'
            : 'Reminders were not enabled here—you can still add the daily reminder to your phone calendar below.',
        );
      }
    } catch {
      setNotifyStatus(
        isHiUi
          ? 'यहाँ रिमाइंडर चालू नहीं हो सका। आप इसे अपने फ़ोन कैलेंडर में जोड़ सकते हैं।'
          : 'Reminders could not be enabled here—you can add the daily reminder to your phone calendar below.',
      );
    }
  };

  const handleTestNotification = async () => {
    if (typeof Notification === 'undefined') {
      setNotifyStatus(
        isHiUi
          ? 'इस डिवाइस पर सीधी सूचना उपलब्ध नहीं है। आप इसे अपने फ़ोन कैलेंडर में जोड़ सकते हैं।'
          : 'Direct reminders are not available on this device—please use the phone calendar option below.',
      );
      return;
    }
    let perm = Notification.permission;
    if (perm === 'default') {
      perm = await Notification.requestPermission();
    }
    if (perm !== 'granted') {
      setNotifyStatus(
        isHiUi
          ? 'कृपया अपने ब्राउज़र में सूचना की अनुमति दें या नीचे दिए बटन से फ़ोन कैलेंडर में जोड़ें।'
          : 'Please allow notifications in your browser settings, or add the reminder to your phone calendar below.',
      );
      return;
    }

    try {
      await showGeetaReminderNotification({
        uiLocale: prefs.uiLocale,
        tag: 'geeta-test-reminder',
        journeyDay,
        previewVerse,
        onFallbackClick: tab => {
          if (tab === 'ask') {
            onGoToAskGita();
          } else {
            onGoToToday?.();
          }
        },
      });
      setNotifyStatus(isHiUi ? 'परीक्षण रिमाइंडर भेज दिया गया है।' : 'A test reminder has been sent.');
    } catch {
      setNotifyStatus(
        isHiUi
          ? 'यहाँ पॉपअप सीमित हैं। समय पर याद दिलाने के लिए कृपया ऐप को होम स्क्रीन पर जोड़ें या फ़ोन कैलेंडर उपयोग करें।'
          : 'Pop-up reminders are limited here—please add the app to your home screen or use the phone calendar option below.',
      );
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[var(--border-hairline)]">
        <div>
          <p className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
            {t.saved.meta(readCount, totalVerses, streak.currentStreak)}
          </p>
          <h1
            className={`${
              isHiUi ? 'font-devanagari' : 'font-display'
            } text-3xl sm:text-4xl font-semibold text-[var(--text-primary)] mt-1`}
          >
            {t.saved.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] w-full sm:w-auto">
          {(
            [
              {id: 'bookmarks', label: t.saved.tabBookmarks(bookmarkedVerses.length)},
              {id: 'notes', label: t.saved.tabNotes(noteEntries.length)},
              {id: 'qa', label: t.saved.tabQa(qaHistory.length)},
              {id: 'reminders', label: t.saved.tabReminders},
              {id: 'sources', label: t.saved.tabSources},
            ] as {id: SavedSubTab; label: string}[]
          ).map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`min-h-[38px] flex-1 sm:flex-none px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap text-center transition-colors cursor-pointer ${
                subTab === tab.id
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {subTab === 'bookmarks' && (
        <section>
          {bookmarkedVerses.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center">
              <Bookmark className="w-6 h-6 mx-auto text-[var(--text-muted)]" />
              <p className="font-display text-2xl text-[var(--text-primary)] mt-3">
                {t.saved.emptyBookmarksTitle}
              </p>
              <p className="text-sm text-[var(--text-muted)] mt-1">
                {t.saved.emptyBookmarksDesc}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)]">
              {bookmarkedVerses.map(verse => (
                <div key={verse.id} className="py-5 flex items-start justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => onOpenVerse(verse)}
                    className="text-left flex-1 min-w-0 cursor-pointer group"
                  >
                    <p className="text-xs text-[var(--text-muted)] tabular-nums">
                      {t.chapters.verseLabel(verse.chapter, verse.verse)}
                      {notes[verse.id] ? ` · ${t.saved.hasNote}` : ''}
                    </p>
                    <p className="font-devanagari text-base sm:text-lg font-medium text-[var(--text-primary)] mt-1 group-hover:text-[var(--accent-primary)] transition-colors">
                      {verse.sanskrit.replace(/\n+/g, ' ')}
                    </p>
                    {(prefs.language === 'both' || prefs.language === 'hi') && (
                      <p className="font-devanagari text-sm text-[var(--text-secondary)] mt-1.5 line-clamp-2 max-w-2xl">
                        {verse.hindi}
                      </p>
                    )}
                    {(prefs.language === 'both' || prefs.language === 'en') && (
                      <p className="text-sm text-[var(--text-muted)] mt-1 line-clamp-2 max-w-2xl">
                        {verse.english}
                      </p>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleBookmark(verse.id)}
                    aria-label={`Remove bookmark for verse ${verse.id}`}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] text-[var(--accent-primary)] cursor-pointer shrink-0"
                  >
                    <Bookmark className="w-4 h-4" fill="currentColor" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {subTab === 'notes' && (
        <section>
          {noteEntries.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center">
              <NotebookPen className="w-6 h-6 mx-auto text-[var(--text-muted)]" />
              <p className="font-display text-2xl text-[var(--text-primary)] mt-3">
                {t.saved.emptyNotesTitle}
              </p>
              <p className="text-sm text-[var(--text-muted)] mt-1">
                {t.saved.emptyNotesDesc}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {noteEntries.map(({verse, note}) => (
                <div
                  key={verse.id}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 hover:border-[var(--border-strong)] transition-colors flex items-start justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => onOpenVerse(verse)}
                    className="flex-1 min-w-0 text-left cursor-pointer space-y-2"
                  >
                    <div className="flex items-center justify-between gap-3 text-xs text-[var(--text-muted)] tabular-nums">
                      <span>{t.chapters.verseLabel(verse.chapter, verse.verse)}</span>
                      <span>{new Date(note.updatedAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-sm sm:text-[15px] text-[var(--text-primary)] leading-relaxed whitespace-pre-line">
                      {note.text}
                    </p>
                    <p className="font-devanagari text-xs text-[var(--text-muted)] line-clamp-1 pt-2 border-t border-[var(--border-hairline)]">
                      {verse.sanskrit.replace(/\n+/g, ' ')}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteNote(verse.id)}
                    aria-label={`Delete reflection note for verse ${verse.id}`}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {subTab === 'qa' && (
        <section>
          {qaHistory.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center space-y-4">
              <p className="font-display text-2xl text-[var(--text-primary)]">
                {t.saved.emptyQaTitle}
              </p>
              <p className="text-sm text-[var(--text-muted)]">{t.saved.emptyQaDesc}</p>
              <button
                type="button"
                onClick={onGoToAskGita}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-[var(--accent-on-primary)] cursor-pointer"
              >
                <span>{t.saved.openAskGita}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {qaHistory.map(entry => (
                <article
                  key={entry.id}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-[var(--accent-primary)]">
                        {entry.innerConflictConcept}
                      </p>
                      <h3 className="font-display text-2xl font-semibold text-[var(--text-primary)] mt-0.5">
                        {isHiUi || prefs.language === 'hi'
                          ? entry.problemTitleHi
                          : entry.problemTitleEn}
                      </h3>
                      <p className="text-xs text-[var(--text-muted)] mt-1 italic">
                        &ldquo;{entry.question}&rdquo;
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteQaEntry(entry.id)}
                      aria-label="Delete saved Q&A"
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--accent-primary)] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                    {isHiUi || prefs.language === 'hi' ? entry.guidanceHi : entry.guidanceEn}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-hairline)]">
                    {entry.matchedVerses.map(mv => {
                      const v = versesById.get(`${mv.chapter}.${mv.verse}`);
                      if (!v) return null;
                      return (
                        <button
                          key={`${mv.chapter}.${mv.verse}`}
                          type="button"
                          onClick={() => onOpenVerse(v)}
                          className="min-h-[36px] px-3 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer tabular-nums"
                        >
                          {t.saved.readBg(v.id)}
                        </button>
                      );
                    })}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {subTab === 'reminders' && (
        <section className="max-w-2xl space-y-6">
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 sm:p-6 space-y-5">
            <div className="min-w-0">
              <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <Bell className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
                <span>{t.saved.reminderTitle}</span>
              </h2>
              <p className="text-sm text-[var(--text-secondary)] mt-1">
                {t.saved.reminderDesc}
              </p>
            </div>

            {/* Time Picker & Quick Presets */}
            <div className="pt-4 border-t border-[var(--border-hairline)] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <label
                  htmlFor="daily-reminder-time"
                  className="text-sm font-medium text-[var(--text-primary)]"
                >
                  {t.saved.preferredTime}
                </label>
                <input
                  id="daily-reminder-time"
                  type="time"
                  value={reminder.time}
                  onChange={e => onUpdateReminder({time: e.target.value})}
                  className="min-h-[42px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm font-medium text-[var(--text-primary)] tabular-nums"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {t.saved.presets.map(preset => (
                  <button
                    key={preset.time}
                    type="button"
                    onClick={() => onUpdateReminder({time: preset.time})}
                    className={`min-h-[36px] px-3 py-1 rounded-lg border text-xs font-medium cursor-pointer tabular-nums ${
                      reminder.time === preset.time
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Primary Closed-App Phone Calendar Alarm */}
            <div className="pt-4 border-t border-[var(--border-hairline)] space-y-3">
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {t.saved.phoneAlarmTitle}
                </p>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                  {t.saved.phoneAlarmDesc}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
                <a
                  href={buildGoogleCalendarUrl(reminder.time, isHiUi)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[var(--accent-primary)] text-xs font-medium text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] transition-colors"
                >
                  <CalendarPlus className="w-4 h-4 shrink-0" />
                  <span>{t.saved.addGoogleCalendar}</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-80 shrink-0" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    downloadDailyCalendarIcs(reminder.time, isHiUi);
                    setNotifyStatus(
                      isHiUi
                        ? 'कैलेंडर रिमाइंडर फ़ाइल डाउनलोड हो गई है — दैनिक रिमाइंडर जोड़ने के लिए इसे खोलें।'
                        : 'Calendar reminder file downloaded — open it to add your daily reminder.',
                    );
                  }}
                  className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                >
                  <CalendarPlus className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                  <span>{t.saved.addCalendar}</span>
                </button>
              </div>
            </div>

            {/* Secondary In-App Notification */}
            <div className="pt-4 border-t border-[var(--border-hairline)] space-y-3">
              <p className="text-xs font-medium text-[var(--text-muted)]">
                {t.saved.inAppTitle}
              </p>
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={handleEnableNotifications}
                  className={`w-full sm:w-auto min-h-[42px] px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    reminder.enabled
                      ? 'bg-[var(--accent-indigo)] text-white'
                      : 'border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {reminder.enabled ? t.saved.reminderOn : t.saved.enablePush}
                </button>
                <button
                  type="button"
                  onClick={handleTestNotification}
                  className="w-full sm:w-auto min-h-[42px] px-4 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                >
                  {t.saved.testNotification}
                </button>
              </div>

              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                {t.saved.reminderNote}
              </p>

              {notifyStatus && (
                <p role="status" className="text-xs font-medium text-[var(--accent-primary)]">
                  {notifyStatus}
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Honorary Mentions & Open-Source Sources Tab */}
      {subTab === 'sources' && (
        <section className="max-w-3xl space-y-5">
          {/* Direct In-App Suggestions & Appreciation Card */}
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <MessageSquareHeart className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
                <span>{t.feedback.cardTitle}</span>
              </h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                {t.feedback.cardDesc}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenFeedback}
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-medium text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <MessageSquareHeart className="w-4 h-4 shrink-0" />
              <span>{t.feedback.openBoxCta}</span>
            </button>
          </div>

          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 sm:p-6 space-y-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <Heart className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
                <span>{t.sources.title}</span>
              </h2>
              <p className="text-sm text-[var(--text-secondary)] mt-1 leading-relaxed">
                {t.sources.subtitle}
              </p>
            </div>

            <div className="divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)]">
              {HONORARY_SOURCES.map((source, idx) => (
                <div key={source.id} className="py-4 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm sm:text-base font-semibold text-[var(--text-primary)]">
                      <span className="text-xs font-normal text-[var(--text-muted)] tabular-nums mr-2">
                        0{idx + 1}.
                      </span>
                      {isHiUi ? source.nameHi : source.nameEn}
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
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                    {isHiUi ? source.roleHi : source.roleEn}
                  </p>
                </div>
              ))}
            </div>

            <p className="text-xs text-[var(--text-muted)] pt-2 border-t border-[var(--border-hairline)]">
              {t.sources.githubNote}
            </p>
          </div>
        </section>
      )}
    </div>
  );
};
