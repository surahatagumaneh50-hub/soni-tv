import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";
import { getMusicPrefs, subscribeMusicPrefs, type MusicPrefs } from "@/hooks/useMusicPrefs";
import { fetchMusicSettings, DEFAULT_MUSIC_SETTINGS, type MusicSettings } from "@/hooks/useMusicSettings";

export interface Track {
  id: string; // youtube video id
  title: string;
  artist: string;
  thumbnail: string;
  duration?: string | null;
}

type RepeatMode = "off" | "all" | "one";

interface MusicPlayerContextType {
  current: Track | null;
  queue: Track[];
  index: number;
  isPlaying: boolean;
  isReady: boolean;
  progress: number; // seconds
  duration: number; // seconds
  volume: number; // 0-100
  shuffle: boolean;
  repeat: RepeatMode;
  rate: number;
  fullscreen: boolean;
  backgroundNotice: string | null;
  playTrack: (track: Track, queue?: Track[]) => void;
  playQueue: (tracks: Track[], startIndex?: number) => void;
  addToQueue: (track: Track) => void;
  removeFromQueue: (id: string) => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  seek: (seconds: number) => void;
  setVolume: (v: number) => void;
  setShuffle: (v: boolean) => void;
  cycleRepeat: () => void;
  setRate: (r: number) => void;
  setFullscreen: (v: boolean) => void;
  stop: () => void;
}

const Ctx = createContext<MusicPlayerContextType | null>(null);

const RECENT_KEY = "soni_music_recent";
const SESSION_KEY = "soni_music_session";

export function getRecentTracks(): Track[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
  } catch {
    return [];
  }
}

function pushRecent(track: Track) {
  const list = getRecentTracks().filter((t) => t.id !== track.id);
  list.unshift(track);
  localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 30)));
}

interface SavedSession {
  queue: Track[];
  index: number;
  position: number;
}

function readSession(): SavedSession | null {
  try {
    const s = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    if (s && Array.isArray(s.queue) && s.queue.length) return s as SavedSession;
  } catch { /* ignore */ }
  return null;
}

const QUALITY_MAP: Record<string, string> = {
  auto: "default",
  low: "small",
  medium: "medium",
  high: "hd720",
};

let apiPromise: Promise<any> | null = null;
function loadYouTubeApi(): Promise<any> {
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve) => {
    const w = window as any;
    if (w.YT && w.YT.Player) return resolve(w.YT);
    const prev = w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve(w.YT);
    };
    if (!document.getElementById("yt-iframe-api")) {
      const s = document.createElement("script");
      s.id = "yt-iframe-api";
      s.src = "https://www.youtube.com/iframe_api";
      document.body.appendChild(s);
    }
  });
  return apiPromise;
}

export function MusicPlayerProvider({ children }: { children: React.ReactNode }) {
  const [queue, setQueue] = useState<Track[]>([]);
  const [index, setIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(80);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>("off");
  const [rate, setRateState] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);
  const [backgroundNotice, setBackgroundNotice] = useState<string | null>(null);

  const playerRef = useRef<any>(null);
  const pendingRef = useRef<{ id: string; start?: number; autoplay?: boolean } | null>(null);
  const prefsRef = useRef<MusicPrefs>(getMusicPrefs());
  const adminRef = useRef<MusicSettings>(DEFAULT_MUSIC_SETTINGS);
  const stateRef = useRef({ index, queue, repeat, shuffle });
  stateRef.current = { index, queue, repeat, shuffle };
  const sleepRef = useRef<number | null>(null);
  const resumeOnReturnRef = useRef(false);

  const current = index >= 0 ? queue[index] ?? null : null;

  // Keep prefs + admin settings fresh
  useEffect(() => {
    const unsub = subscribeMusicPrefs((p) => {
      prefsRef.current = p;
      applyQuality(p.quality);
      armSleepTimer(p.sleepTimer);
    });
    fetchMusicSettings().then((s) => {
      adminRef.current = s;
      if (localStorage.getItem("soni_music_prefs") === null) {
        prefsRef.current = { ...prefsRef.current, backgroundPlayback: s.background_playback_default };
      }
      if (!s.background_playback_enabled) {
        setBackgroundNotice("Background playback is currently disabled by the SONI TV team.");
      }
    });

    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyQuality = (q: string) => {
    const p = playerRef.current;
    const prefs = prefsRef.current;
    const level = prefs.dataSaver ? "small" : QUALITY_MAP[q] || "default";
    p?.setPlaybackQuality?.(level);
  };

  const armSleepTimer = useCallback((minutes: number) => {
    if (sleepRef.current) window.clearTimeout(sleepRef.current);
    sleepRef.current = null;
    if (!minutes) return;
    sleepRef.current = window.setTimeout(() => {
      playerRef.current?.pauseVideo?.();
      setIsPlaying(false);
    }, minutes * 60 * 1000);
  }, []);

  const playAt = useCallback((i: number, startAt?: number, autoplay = true) => {
    const q = stateRef.current.queue;
    if (!q[i]) return;
    setIndex(i);
    pushRecent(q[i]);
    const p = playerRef.current;
    if (p && p.loadVideoById) {
      if (autoplay) {
        p.loadVideoById({ videoId: q[i].id, startSeconds: startAt || 0 });
        setIsPlaying(true);
      } else {
        p.cueVideoById?.({ videoId: q[i].id, startSeconds: startAt || 0 });
      }
      applyQuality(prefsRef.current.quality);
    } else {
      pendingRef.current = { id: q[i].id, start: startAt, autoplay };
    }
  }, []);

  const next = useCallback(() => {
    const { index: i, queue: q, shuffle: sh, repeat: rp } = stateRef.current;
    if (!q.length) return;
    if (rp === "one") return playAt(i);
    if (!prefsRef.current.autoplayNext && rp === "off") {
      // still allow manual next; auto-advance handled in onStateChange
    }
    let n = sh ? Math.floor(Math.random() * q.length) : i + 1;
    if (n >= q.length) {
      if (rp === "all") n = 0;
      else return setIsPlaying(false);
    }
    playAt(n);
  }, [playAt]);

  const prev = useCallback(() => {
    const { index: i } = stateRef.current;
    if (progress > 4) {
      playerRef.current?.seekTo?.(0, true);
      return;
    }
    playAt(Math.max(0, i - 1));
  }, [playAt, progress]);

  // Init player + restore last session
  useEffect(() => {
    let destroyed = false;
    const saved = readSession();
    if (saved) {
      setQueue(saved.queue);
      stateRef.current.queue = saved.queue;
      setIndex(saved.index);
      pendingRef.current = { id: saved.queue[saved.index]?.id, start: saved.position, autoplay: false };
    }
    loadYouTubeApi().then((YT) => {
      if (destroyed) return;
      playerRef.current = new YT.Player("soni-music-yt", {
        height: "100%",
        width: "100%",
        playerVars: { autoplay: 1, playsinline: 1, rel: 0, modestbranding: 1 },
        events: {
          onReady: (e: any) => {
            setIsReady(true);
            e.target.setVolume(volume);
            const pending = pendingRef.current;
            if (pending?.id) {
              if (pending.autoplay === false) {
                e.target.cueVideoById({ videoId: pending.id, startSeconds: pending.start || 0 });
              } else {
                e.target.loadVideoById({ videoId: pending.id, startSeconds: pending.start || 0 });
                setIsPlaying(true);
              }
              pendingRef.current = null;
            }
            applyQuality(prefsRef.current.quality);
            armSleepTimer(prefsRef.current.sleepTimer);
          },
          onStateChange: (e: any) => {
            const YTS = (window as any).YT.PlayerState;
            if (e.data === YTS.ENDED) {
              if (prefsRef.current.autoplayNext || stateRef.current.repeat !== "off") next();
              else setIsPlaying(false);
            } else if (e.data === YTS.PLAYING) setIsPlaying(true);
            else if (e.data === YTS.PAUSED) setIsPlaying(false);
          },
          onError: () => {
            setBackgroundNotice("This track could not be played by the provider. Skipping to the next one.");
            next();
          },
        },
      });
    });
    return () => {
      destroyed = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Progress ticker + session persistence
  useEffect(() => {
    const t = setInterval(() => {
      const p = playerRef.current;
      if (p?.getCurrentTime) {
        const pos = p.getCurrentTime() || 0;
        const dur = p.getDuration() || 0;
        setProgress(pos);
        setDuration(dur);
        const { queue: q, index: i } = stateRef.current;
        if (q.length && i >= 0) {
          localStorage.setItem(SESSION_KEY, JSON.stringify({ queue: q, index: i, position: pos }));
        }
        if ("mediaSession" in navigator && dur > 0) {
          try {
            (navigator as any).mediaSession.setPositionState({
              duration: dur,
              position: Math.min(pos, dur),
              playbackRate: p.getPlaybackRate?.() || 1,
            });
          } catch { /* ignore */ }
        }
      }
    }, 500);
    return () => clearInterval(t);
  }, []);

  const playQueue = useCallback((tracks: Track[], startIndex = 0) => {
    setQueue(tracks);
    stateRef.current.queue = tracks;
    playAt(startIndex);
  }, [playAt]);

  const playTrack = useCallback((track: Track, q?: Track[]) => {
    const list = q && q.length ? q : [track];
    const i = Math.max(0, list.findIndex((t) => t.id === track.id));
    playQueue(list, i);
  }, [playQueue]);

  const addToQueue = useCallback((track: Track) => {
    setQueue((prevQ) => (prevQ.some((t) => t.id === track.id) ? prevQ : [...prevQ, track]));
  }, []);

  const removeFromQueue = useCallback((id: string) => {
    setQueue((prevQ) => prevQ.filter((t) => t.id !== id));
  }, []);

  const toggle = useCallback(() => {
    const p = playerRef.current;
    if (!p) return;
    if (isPlaying) p.pauseVideo();
    else p.playVideo();
  }, [isPlaying]);

  const seek = useCallback((s: number) => {
    playerRef.current?.seekTo?.(s, true);
    setProgress(s);
  }, []);

  const setVolume = useCallback((v: number) => {
    setVolumeState(v);
    playerRef.current?.setVolume?.(v);
  }, []);

  const setRate = useCallback((r: number) => {
    setRateState(r);
    playerRef.current?.setPlaybackRate?.(r);
  }, []);

  const cycleRepeat = useCallback(() => {
    setRepeat((r) => (r === "off" ? "all" : r === "all" ? "one" : "off"));
  }, []);

  const stop = useCallback(() => {
    playerRef.current?.stopVideo?.();
    setIsPlaying(false);
    setIndex(-1);
    setQueue([]);
    setFullscreen(false);
    localStorage.removeItem(SESSION_KEY);
    if ("mediaSession" in navigator) {
      (navigator as any).mediaSession.metadata = null;
      (navigator as any).mediaSession.playbackState = "none";
    }
  }, []);

  // ---- Media Session: lock screen / notification / Bluetooth / car controls ----
  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const ms = (navigator as any).mediaSession;
    const admin = adminRef.current;
    if (!current || !admin.lockscreen_controls) {
      ms.metadata = null;
      return;
    }
    const art = admin.notification_show_artwork && current.thumbnail
      ? [
          { src: current.thumbnail, sizes: "320x180", type: "image/jpeg" },
          { src: current.thumbnail, sizes: "512x512", type: "image/jpeg" },
        ]
      : [];
    ms.metadata = new (window as any).MediaMetadata({
      title: current.title,
      artist: current.artist,
      album: admin.notification_subtitle || "SONI TV Music",
      artwork: art,
    });
  }, [current]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const ms = (navigator as any).mediaSession;
    ms.playbackState = isPlaying ? "playing" : "paused";
  }, [isPlaying]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const ms = (navigator as any).mediaSession;
    const handlers: [string, ((d?: any) => void) | null][] = [
      ["play", () => playerRef.current?.playVideo?.()],
      ["pause", () => playerRef.current?.pauseVideo?.()],
      ["previoustrack", () => prev()],
      ["nexttrack", () => next()],
      ["stop", () => stop()],
      ["seekto", (d: any) => d?.seekTime != null && seek(d.seekTime)],
      ["seekbackward", (d: any) => seek(Math.max(0, (playerRef.current?.getCurrentTime?.() || 0) - (d?.seekOffset || 10)))],
      ["seekforward", (d: any) => seek((playerRef.current?.getCurrentTime?.() || 0) + (d?.seekOffset || 10))],
    ];
    handlers.forEach(([a, h]) => {
      try { ms.setActionHandler(a, h); } catch { /* unsupported action */ }
    });
    return () => handlers.forEach(([a]) => {
      try { ms.setActionHandler(a, null); } catch { /* ignore */ }
    });
  }, [next, prev, seek, stop]);

  // ---- Background playback policy ----
  useEffect(() => {
    const onVisibility = () => {
      const allowed = prefsRef.current.backgroundPlayback && adminRef.current.background_playback_enabled;
      if (document.visibilityState === "hidden") {
        if (!allowed && playerRef.current?.getPlayerState?.() === 1) {
          resumeOnReturnRef.current = true;
          playerRef.current?.pauseVideo?.();
          setIsPlaying(false);
        }
      } else if (resumeOnReturnRef.current) {
        resumeOnReturnRef.current = false;
        playerRef.current?.playVideo?.();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // ---- Auto-resume after headset / Bluetooth reconnection ----
  useEffect(() => {
    const md = navigator.mediaDevices as any;
    if (!md?.addEventListener) return;
    const onChange = () => {
      if (!prefsRef.current.autoResumeHeadset) return;
      if (stateRef.current.index >= 0 && playerRef.current?.getPlayerState?.() === 2) {
        playerRef.current?.playVideo?.();
      }
    };
    md.addEventListener("devicechange", onChange);
    return () => md.removeEventListener("devicechange", onChange);
  }, []);

  return (
    <Ctx.Provider
      value={{
        current, queue, index, isPlaying, isReady, progress, duration, volume,
        shuffle, repeat, rate, fullscreen, backgroundNotice,
        playTrack, playQueue, addToQueue, removeFromQueue, toggle, next, prev,
        seek, setVolume, setShuffle, cycleRepeat, setRate, setFullscreen, stop,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useMusicPlayer() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useMusicPlayer must be used within MusicPlayerProvider");
  return ctx;
}

export function formatTime(s: number) {
  if (!s || !isFinite(s)) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}
