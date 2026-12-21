import {useCallback, useEffect, useRef, useState} from 'react';
import type {GitaVerse} from '../types/gita';

const AUDIO_CACHE_NAME = 'gita-human-recitation-v1';

export interface HumanAudioState {
  activeVerseId: string | null;
  isPlaying: boolean;
  isLoading: boolean;
  isCachedOffline: boolean;
  currentTime: number;
  duration: number;
  playbackRate: number;
  loop: boolean;
  error: string | null;
  queueActive: boolean;
  queueLabel: string | null;
  queueIndex: number;
  queueTotal: number;
}

/**
 * Deduplicates consecutive verses that share the exact same combined MP3 file
 * (e.g., 1_16-18.mp3) so Play All mode never repeats the same clip back-to-back.
 */
function buildUniqueAudioQueue(verses: GitaVerse[]): GitaVerse[] {
  const result: GitaVerse[] = [];
  let lastUrl = '';
  for (const v of verses) {
    if (!v.audioUrl) continue;
    if (v.audioUrl === lastUrl) continue;
    lastUrl = v.audioUrl;
    result.push(v);
  }
  return result;
}

/**
 * Plays authentic human Sanskrit chanting MP3 recordings (zero machine TTS).
 * Streams through `/api/audio?url=...` and stores played clips in browser Cache Storage
 * so previously listened verses replay seamlessly even when offline.
 */
export function useHumanAudio(onEndedVerse?: (verseId: string) => void) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const playRequestIdRef = useRef(0);
  const onEndedRef = useRef(onEndedVerse);
  onEndedRef.current = onEndedVerse;

  const queueRef = useRef<GitaVerse[]>([]);
  const queueIndexRef = useRef<number>(-1);
  const queueLabelRef = useRef<string | null>(null);

  const [state, setState] = useState<HumanAudioState>({
    activeVerseId: null,
    isPlaying: false,
    isLoading: false,
    isCachedOffline: false,
    currentTime: 0,
    duration: 0,
    playbackRate: 1,
    loop: false,
    error: null,
    queueActive: false,
    queueLabel: null,
    queueIndex: 0,
    queueTotal: 0,
  });

  const loopRef = useRef(state.loop);
  loopRef.current = state.loop;
  const rateRef = useRef(state.playbackRate);
  rateRef.current = state.playbackRate;
  const activeVerseRef = useRef(state.activeVerseId);
  activeVerseRef.current = state.activeVerseId;

  const loadAndPlayVerse = useCallback(
    async (
      verse: GitaVerse,
      queueMeta: {active: boolean; label: string | null; index: number; total: number},
    ) => {
      const audio = audioRef.current;
      if (!audio || !verse.audioUrl) return;

      const requestId = ++playRequestIdRef.current;

      audio.pause();
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }

      setState(prev => ({
        ...prev,
        activeVerseId: verse.id,
        isPlaying: false,
        isLoading: true,
        currentTime: 0,
        duration: 0,
        error: null,
        queueActive: queueMeta.active,
        queueLabel: queueMeta.label,
        queueIndex: queueMeta.index,
        queueTotal: queueMeta.total,
      }));

      const proxyUrl = `/api/audio?url=${encodeURIComponent(verse.audioUrl)}`;

      try {
        let response: Response | undefined;
        let fromCache = false;

        if (typeof caches !== 'undefined') {
          try {
            const cache = await caches.open(AUDIO_CACHE_NAME);
            response = await cache.match(proxyUrl);
            if (response) {
              fromCache = true;
            } else if (navigator.onLine) {
              const fetched = await fetch(proxyUrl);
              if (fetched.ok) {
                await cache.put(proxyUrl, fetched.clone());
                response = fetched;
                fromCache = true;
              }
            }
          } catch {
            // Fall through to direct fetch if Cache API is blocked in private mode
          }
        }

        if (requestId !== playRequestIdRef.current) return;

        if (!response) {
          if (!navigator.onLine) {
            setState(prev => ({
              ...prev,
              isLoading: false,
              isCachedOffline: false,
              error:
                'You are offline and this shlok recording is not saved on your device yet. Listen once online to save it offline.',
            }));
            return;
          }
          const fetched = await fetch(proxyUrl);
          if (!fetched.ok) {
            throw new Error('Recording unavailable');
          }
          response = fetched;
        }

        if (requestId !== playRequestIdRef.current) return;

        const blob = await response.blob();
        if (requestId !== playRequestIdRef.current) return;

        const objUrl = URL.createObjectURL(blob);
        objectUrlRef.current = objUrl;

        audio.src = objUrl;
        audio.playbackRate = rateRef.current;
        audio.currentTime = 0;

        setState(prev => ({
          ...prev,
          isCachedOffline: fromCache,
        }));

        await audio.play();
      } catch {
        if (requestId !== playRequestIdRef.current) return;
        setState(prev => ({
          ...prev,
          isLoading: false,
          isPlaying: false,
          error: navigator.onLine
            ? 'Could not load the human recitation for this verse. Please try again.'
            : 'Offline: this verse recitation has not been cached yet.',
        }));
      }
    },
    [],
  );

  const loadAndPlayRef = useRef(loadAndPlayVerse);
  loadAndPlayRef.current = loadAndPlayVerse;

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audioRef.current = audio;

    const handleTimeUpdate = () => {
      setState(prev => ({
        ...prev,
        currentTime: audio.currentTime || 0,
        duration: Number.isFinite(audio.duration) ? audio.duration : prev.duration,
      }));
    };

    const handleLoadedMetadata = () => {
      setState(prev => ({
        ...prev,
        duration: Number.isFinite(audio.duration) ? audio.duration : 0,
      }));
    };

    const handlePlay = () => {
      setState(prev => ({...prev, isPlaying: true, isLoading: false, error: null}));
    };

    const handlePause = () => {
      setState(prev => ({...prev, isPlaying: false}));
    };

    const handleEnded = () => {
      if (loopRef.current) {
        audio.currentTime = 0;
        audio.play().catch(() => undefined);
        return;
      }

      const endedId = activeVerseRef.current;
      if (endedId && onEndedRef.current) {
        onEndedRef.current(endedId);
      }

      // Auto-advance to the next track when a Play All queue is active
      if (queueRef.current.length > 0 && queueIndexRef.current >= 0) {
        const nextIdx = queueIndexRef.current + 1;
        if (nextIdx < queueRef.current.length) {
          queueIndexRef.current = nextIdx;
          const nextVerse = queueRef.current[nextIdx];
          void loadAndPlayRef.current(nextVerse, {
            active: true,
            label: queueLabelRef.current,
            index: nextIdx,
            total: queueRef.current.length,
          });
          return;
        }
      }

      queueRef.current = [];
      queueIndexRef.current = -1;
      queueLabelRef.current = null;
      setState(prev => ({
        ...prev,
        activeVerseId: null,
        isPlaying: false,
        currentTime: 0,
        queueActive: false,
        queueLabel: null,
        queueIndex: 0,
        queueTotal: 0,
      }));
    };

    const handleError = () => {
      setState(prev => ({
        ...prev,
        isPlaying: false,
        isLoading: false,
        error: navigator.onLine
          ? 'This human recitation recording could not be loaded right now.'
          : 'Offline: play a verse once while online to cache its human recitation for offline listening.',
      }));
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  const checkIsCached = useCallback(async (audioUrl: string): Promise<boolean> => {
    if (!audioUrl || typeof caches === 'undefined') return false;
    try {
      const proxyUrl = `/api/audio?url=${encodeURIComponent(audioUrl)}`;
      const cache = await caches.open(AUDIO_CACHE_NAME);
      const match = await cache.match(proxyUrl);
      return Boolean(match);
    } catch {
      return false;
    }
  }, []);

  const playVerse = useCallback(
    async (verse: GitaVerse) => {
      const audio = audioRef.current;
      if (!audio || !verse.audioUrl) return;

      // Toggle pause/resume if same verse is already active
      if (activeVerseRef.current === verse.id && audio.src) {
        if (audio.paused) {
          try {
            await audio.play();
          } catch {
            setState(prev => ({
              ...prev,
              error: 'Tap Play again to start the recitation.',
            }));
          }
        } else {
          audio.pause();
        }
        return;
      }

      // Starting an individual verse exits any previous Play All queue
      queueRef.current = [];
      queueIndexRef.current = -1;
      queueLabelRef.current = null;

      await loadAndPlayVerse(verse, {
        active: false,
        label: null,
        index: 0,
        total: 0,
      });
    },
    [loadAndPlayVerse],
  );

  const playQueue = useCallback(
    async (verses: GitaVerse[], label?: string) => {
      const audio = audioRef.current;
      const queue = buildUniqueAudioQueue(verses);
      if (!audio || queue.length === 0) return;

      const resolvedLabel = label || null;

      // If this exact queue is already active, toggle pause/resume
      if (
        queueRef.current.length > 0 &&
        queueLabelRef.current === resolvedLabel &&
        audio.src
      ) {
        if (audio.paused) {
          try {
            await audio.play();
          } catch {
            setState(prev => ({
              ...prev,
              error: 'Tap Play again to resume the recitation.',
            }));
          }
        } else {
          audio.pause();
        }
        return;
      }

      queueRef.current = queue;
      queueIndexRef.current = 0;
      queueLabelRef.current = resolvedLabel;

      await loadAndPlayVerse(queue[0], {
        active: true,
        label: resolvedLabel,
        index: 0,
        total: queue.length,
      });
    },
    [loadAndPlayVerse],
  );

  const skipNextInQueue = useCallback(() => {
    if (queueRef.current.length === 0) return;
    const nextIdx = queueIndexRef.current + 1;
    if (nextIdx >= queueRef.current.length) return;
    queueIndexRef.current = nextIdx;
    void loadAndPlayVerse(queueRef.current[nextIdx], {
      active: true,
      label: queueLabelRef.current,
      index: nextIdx,
      total: queueRef.current.length,
    });
  }, [loadAndPlayVerse]);

  const skipPrevInQueue = useCallback(() => {
    if (queueRef.current.length === 0) return;
    const prevIdx = queueIndexRef.current - 1;
    if (prevIdx < 0) return;
    queueIndexRef.current = prevIdx;
    void loadAndPlayVerse(queueRef.current[prevIdx], {
      active: true,
      label: queueLabelRef.current,
      index: prevIdx,
      total: queueRef.current.length,
    });
  }, [loadAndPlayVerse]);

  const stop = useCallback(() => {
    playRequestIdRef.current += 1;
    queueRef.current = [];
    queueIndexRef.current = -1;
    queueLabelRef.current = null;
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setState(prev => ({
      ...prev,
      activeVerseId: null,
      isPlaying: false,
      isLoading: false,
      currentTime: 0,
      error: null,
      queueActive: false,
      queueLabel: null,
      queueIndex: 0,
      queueTotal: 0,
    }));
  }, []);

  const seek = useCallback((time: number) => {
    const audio = audioRef.current;
    if (audio && Number.isFinite(time)) {
      audio.currentTime = Math.max(0, Math.min(time, audio.duration || 0));
      setState(prev => ({...prev, currentTime: audio.currentTime}));
    }
  }, []);

  const setPlaybackRate = useCallback((rate: number) => {
    if (audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
    setState(prev => ({...prev, playbackRate: rate}));
  }, []);

  const toggleLoop = useCallback(() => {
    setState(prev => ({...prev, loop: !prev.loop}));
  }, []);

  return {
    audioState: state,
    playVerse,
    playQueue,
    skipNextInQueue,
    skipPrevInQueue,
    stop,
    seek,
    setPlaybackRate,
    toggleLoop,
    checkIsCached,
  };
}
