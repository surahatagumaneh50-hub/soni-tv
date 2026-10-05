import { useEffect, useRef } from "react";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type YTWin = Window & { YT?: any; onYouTubeIframeAPIReady?: () => void };
let apiPromise: Promise<void> | null = null;
const loadApi = () => {
  const w = window as YTWin;
  if (w.YT?.Player) return Promise.resolve();
  if (!apiPromise) apiPromise = new Promise((res) => {
    const prev = w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady = () => { prev?.(); res(); };
    const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; document.head.appendChild(s);
  });
  return apiPromise;
};

export const YouTubePlayer = ({ videoId, startAt = 0, onEnded, className }: { videoId: string; startAt?: number; onEnded?: () => void; className?: string }) => {
  const host = useRef<HTMLDivElement>(null);
  const endRef = useRef(onEnded); endRef.current = onEnded;
  useEffect(() => {
    let player: { destroy: () => void } | null = null; let alive = true;
    loadApi().then(() => {
      if (!alive || !host.current) return;
      const el = document.createElement("div"); host.current.innerHTML = ""; host.current.appendChild(el);
      const YT = (window as YTWin).YT;
      player = new YT.Player(el, {
        videoId, width: "100%", height: "100%",
        playerVars: { autoplay: 1, mute: 1, start: Math.floor(startAt), playsinline: 1, rel: 0, modestbranding: 1 },
        events: {
          onStateChange: (e: { data: number }) => { if (e.data === YT.PlayerState.ENDED) endRef.current?.(); },
          onError: () => endRef.current?.(),
        },
      });
    });
    return () => { alive = false; player?.destroy(); };
  }, [videoId, startAt]);
  return <div ref={host} className={`[&_iframe]:w-full [&_iframe]:h-full ${className ?? ""}`} />;
};
