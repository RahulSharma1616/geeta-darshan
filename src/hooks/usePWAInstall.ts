import {useCallback, useEffect, useState} from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'; platform: string}>;
}

declare global {
  interface Window {
    __deferredPWAInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

const DISMISS_STORAGE_KEY = 'geeta-darshan:install-prompt-dismissed-at';
const DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000;

interface PWAState {
  deferredPrompt: BeforeInstallPromptEvent | null;
  isInstalled: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  isDismissed: boolean;
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    (window.navigator as unknown as {standalone?: boolean}).standalone === true
  );
}

function readDismissed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    if (!Number.isFinite(ts)) return false;
    return Date.now() - ts < DISMISS_TTL_MS;
  } catch {
    return false;
  }
}

const ua = typeof navigator !== 'undefined' ? navigator.userAgent.toLowerCase() : '';

let sharedState: PWAState = {
  deferredPrompt:
    typeof window !== 'undefined' ? window.__deferredPWAInstallPrompt || null : null,
  isInstalled: detectStandalone(),
  isIOS:
    /iphone|ipad|ipod/.test(ua) ||
    (ua.includes('macintosh') && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1),
  isAndroid: /android/.test(ua),
  isDismissed: readDismissed(),
};

const listeners = new Set<() => void>();
let initialized = false;

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function initPWAListeners() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  if (window.__deferredPWAInstallPrompt && !sharedState.deferredPrompt) {
    sharedState = {
      ...sharedState,
      deferredPrompt: window.__deferredPWAInstallPrompt,
    };
  }

  const mediaQuery = window.matchMedia('(display-mode: standalone)');
  const syncStandalone = () => {
    const installed = detectStandalone();
    if (sharedState.isInstalled !== installed) {
      sharedState = {
        ...sharedState,
        isInstalled: installed,
        deferredPrompt: installed ? null : sharedState.deferredPrompt,
      };
      if (installed) {
        window.__deferredPWAInstallPrompt = null;
      }
      notifyListeners();
    }
  };

  const handleBeforeInstallPrompt = (e: Event) => {
    e.preventDefault();
    const promptEvent = e as BeforeInstallPromptEvent;
    window.__deferredPWAInstallPrompt = promptEvent;
    sharedState = {
      ...sharedState,
      deferredPrompt: promptEvent,
    };
    notifyListeners();
  };

  const handleAppInstalled = () => {
    window.__deferredPWAInstallPrompt = null;
    sharedState = {
      ...sharedState,
      isInstalled: true,
      deferredPrompt: null,
    };
    notifyListeners();
  };

  window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  window.addEventListener('appinstalled', handleAppInstalled);
  mediaQuery.addEventListener?.('change', syncStandalone);
}

initPWAListeners();

export type InstallOutcome = 'accepted' | 'dismissed' | 'unavailable';

export function usePWAInstall() {
  const [, setTick] = useState(0);

  useEffect(() => {
    initPWAListeners();
    const onChange = () => setTick(t => t + 1);
    listeners.add(onChange);
    return () => {
      listeners.delete(onChange);
    };
  }, []);

  const install = useCallback(async (): Promise<InstallOutcome> => {
    const promptEvent =
      sharedState.deferredPrompt ||
      (typeof window !== 'undefined' ? window.__deferredPWAInstallPrompt || null : null);
    if (!promptEvent) return 'unavailable';

    // Clear reference immediately because Chromium's BeforeInstallPromptEvent is single-use
    window.__deferredPWAInstallPrompt = null;
    sharedState = {
      ...sharedState,
      deferredPrompt: null,
    };
    notifyListeners();

    try {
      await promptEvent.prompt();
      const {outcome} = await promptEvent.userChoice;
      if (outcome === 'accepted') {
        sharedState = {
          ...sharedState,
          isInstalled: true,
          deferredPrompt: null,
        };
        notifyListeners();
        return 'accepted';
      }
      return 'dismissed';
    } catch {
      return 'unavailable';
    }
  }, []);

  const dismissBanner = useCallback(() => {
    try {
      window.localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {
      // Ignore storage errors
    }
    sharedState = {
      ...sharedState,
      isDismissed: true,
    };
    notifyListeners();
  }, []);

  const isInIframe =
    typeof window !== 'undefined' &&
    (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

  return {
    isInstallable: Boolean(sharedState.deferredPrompt),
    isInstalled: sharedState.isInstalled,
    isIOS: sharedState.isIOS,
    isAndroid: sharedState.isAndroid,
    isInIframe,
    isDismissed: sharedState.isDismissed,
    install,
    dismissBanner,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}
