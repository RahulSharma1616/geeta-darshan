import type {GitaVerse, UiLocale} from '../types/gita';

interface NotificationActionOption {
  action: string;
  title: string;
}

interface ExtendedNotificationOptions extends NotificationOptions {
  actions?: NotificationActionOption[];
  renotify?: boolean;
}

export interface SendReminderParams {
  uiLocale: UiLocale;
  tag: string;
  journeyDay?: number;
  previewVerse?: GitaVerse | null;
  onFallbackClick?: (tab: 'today' | 'ask') => void;
}

/**
 * Displays a rich local PWA notification on Android, iPhone (iOS 16.4+ Home Screen PWA),
 * and Desktop browsers:
 * - Uses `/notification-badge.png` (transparent monochrome lotus silhouette) so Android's
 *   top status bar shows a crisp emblem instead of a blank white square.
 * - Uses `/pwa-192x192.png` as the full-color notification card icon.
 * - Attaches expanded dropdown actions ("Read Today's 10" and "Ask Geeta") on browsers
 *   that support Notification Actions (Android Chrome / Desktop), and gracefully retries
 *   without `actions` on strict engines like iOS Safari so notifications never fail.
 */
export async function showGeetaReminderNotification({
  uiLocale,
  tag,
  journeyDay,
  previewVerse,
  onFallbackClick,
}: SendReminderParams): Promise<boolean> {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
    return false;
  }

  const isHi = uiLocale === 'hi';
  const title = isHi
    ? journeyDay
      ? `गीता दर्शन · दिन ${journeyDay} के १० श्लोक`
      : 'गीता दर्शन — आज के १० श्लोक तैयार हैं'
    : journeyDay
      ? `Geeta Darshan · Day ${journeyDay} Shloks Ready`
      : 'Geeta Darshan — Daily Shlok Reminder';

  const firstLine = previewVerse
    ? previewVerse.sanskrit.split('\n')[0]?.trim() || ''
    : '';

  const body = previewVerse && firstLine
    ? isHi
      ? `श्लोक ${previewVerse.id}: “${firstLine}” — आज के १० श्लोक पढ़ने व सुनने के लिए टैप करें।`
      : `BG ${previewVerse.id}: “${firstLine}” — Tap to read and listen to today’s 10 shloks.`
    : isHi
      ? 'आज के १० भगवद्गीता श्लोक पढ़ने और सुनने के लिए ५ शांत मिनट निकालें।'
      : 'Your 10 daily Bhagavad Geeta shloks are ready for quiet reading and chanting.';

  const baseOptions: ExtendedNotificationOptions = {
    body,
    icon: '/pwa-192x192.png',
    badge: '/notification-badge.png',
    tag,
    renotify: true,
    data: {
      url: '/?tab=today',
      tab: 'today',
      verseId: previewVerse?.id || '',
    },
  };

  const richOptions: ExtendedNotificationOptions = {
    ...baseOptions,
    actions: [
      {
        action: 'read-today',
        title: isHi ? 'आज के श्लोक पढ़ें' : 'Read Today’s 10',
      },
      {
        action: 'ask-geeta',
        title: isHi ? 'गीता से पूछें' : 'Ask Geeta',
      },
    ],
  };

  try {
    const reg =
      (await navigator.serviceWorker?.getRegistration()) ||
      (await navigator.serviceWorker?.ready);

    if (reg && 'showNotification' in reg) {
      try {
        await reg.showNotification(title, richOptions);
        return true;
      } catch {
        // Fallback for iOS Safari or engines that reject `actions` / `renotify`
        await reg.showNotification(title, {
          body: baseOptions.body,
          icon: baseOptions.icon,
          badge: baseOptions.badge,
          tag: baseOptions.tag,
          data: baseOptions.data,
        });
        return true;
      }
    }
  } catch {
    // Fall through to window Notification API
  }

  // Fallback for browsers without active Service Worker registration
  const n = new Notification(title, {
    body: baseOptions.body,
    icon: baseOptions.icon,
    badge: baseOptions.badge,
    tag: baseOptions.tag,
  });
  n.onclick = () => {
    window.focus();
    n.close();
    if (onFallbackClick) {
      onFallbackClick('today');
    }
  };
  return true;
}
