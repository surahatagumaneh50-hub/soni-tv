import { useEffect, useState } from "react";

export type Quality = "auto" | "low" | "medium" | "high";

export interface MusicPrefs {
  backgroundPlayback: boolean;
  autoplayNext: boolean;
  quality: Quality;
  wifiOnly: boolean;
  dataSaver: boolean;
  crossfade: boolean;
  gapless: boolean;
  sleepTimer: number; // minutes, 0 = off
  autoResumeHeadset: boolean;
}

export const DEFAULT_MUSIC_PREFS: MusicPrefs = {
  backgroundPlayback: true,
  autoplayNext: true,
  quality: "auto",
  wifiOnly: false,
  dataSaver: false,
  crossfade: false,
  gapless: true,
  sleepTimer: 0,
  autoResumeHeadset: true,
};

const KEY = "soni_music_prefs";
const EVT = "soni-music-prefs-change";

export function getMusicPrefs(): MusicPrefs {
  try {
    return { ...DEFAULT_MUSIC_PREFS, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return DEFAULT_MUSIC_PREFS;
  }
}

export function setMusicPrefs(patch: Partial<MusicPrefs>) {
  const next = { ...getMusicPrefs(), ...patch };
  localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent(EVT, { detail: next }));
  return next;
}

export function subscribeMusicPrefs(cb: (p: MusicPrefs) => void) {
  const handler = (e: Event) => cb((e as CustomEvent).detail as MusicPrefs);
  window.addEventListener(EVT, handler);
  return () => window.removeEventListener(EVT, handler);
}

/** True when the browser can realistically keep audio alive in the background. */
export function backgroundPlaybackSupported() {
  if (typeof navigator === "undefined") return false;
  return "mediaSession" in navigator;
}

export function backgroundUnavailableReason(): string | null {
  if (typeof navigator === "undefined") return null;
  if (!("mediaSession" in navigator)) {
    return "Your browser does not expose media controls, so playback may stop when you leave the app.";
  }
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const standalone = window.matchMedia?.("(display-mode: standalone)")?.matches;
  if (isIOS && !standalone) {
    return "On iPhone/iPad, add SONI TV to your Home Screen for the most reliable background playback. Some providers still stop audio when the screen locks.";
  }
  return null;
}

export function useMusicPrefs() {
  const [prefs, setPrefs] = useState<MusicPrefs>(() => getMusicPrefs());
  useEffect(() => subscribeMusicPrefs(setPrefs), []);
  return { prefs, update: (p: Partial<MusicPrefs>) => setPrefs(setMusicPrefs(p)) };
}
