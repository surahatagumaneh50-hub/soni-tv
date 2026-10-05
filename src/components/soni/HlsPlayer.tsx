import { useEffect, useRef, useState } from "react";
import Hls from "hls.js";
import { Play, Pause, Volume2, VolumeX, Maximize, PictureInPicture2 } from "lucide-react";
import { isHls } from "@/lib/soniLive";

interface Props {
  src: string;
  poster?: string;
  live?: boolean;
  autoPlay?: boolean;
  onEnded?: () => void;
  onFatalError?: (msg: string) => void;
  onPlaying?: () => void;
  className?: string;
  startAt?: number;
}

const MAX_RETRIES = 5;

export const HlsPlayer = ({ src, poster, live, autoPlay = true, onEnded, onFatalError, onPlaying, className, startAt }: Props) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [volume, setVolume] = useState(1);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;
    let hls: Hls | null = null;
    let retries = 0;
    let retryTimer: number | undefined;
    video.muted = true;

    const tryPlay = () => { if (autoPlay) video.play().catch(() => {}); };

    if (isHls(src) && Hls.isSupported()) {
      hls = new Hls({ lowLatencyMode: !!live, startPosition: startAt && startAt > 0 ? startAt : -1 });
      hls.loadSource(src);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => { retries = 0; tryPlay(); });
      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (!data.fatal || !hls) return;
        if (data.type === Hls.ErrorTypes.MEDIA_ERROR) { hls.recoverMediaError(); return; }
        if (retries < MAX_RETRIES) {
          retries++;
          retryTimer = window.setTimeout(() => hls?.startLoad(), 2000 * retries);
        } else {
          onFatalError?.("Unable to connect to the live broadcast.");
        }
      });
    } else {
      // Native HLS (Safari/iOS/Android WebView) or MP4
      video.src = src;
      video.addEventListener("loadedmetadata", () => { if (startAt && startAt > 0 && startAt < (video.duration || Infinity)) video.currentTime = startAt; tryPlay(); }, { once: true });
      const onErr = () => {
        if (retries < MAX_RETRIES) {
          retries++;
          retryTimer = window.setTimeout(() => { video.src = src; video.load(); }, 2000 * retries);
        } else onFatalError?.("Unable to connect to the live broadcast.");
      };
      video.addEventListener("error", onErr);
      return () => { video.removeEventListener("error", onErr); clearTimeout(retryTimer); video.removeAttribute("src"); video.load(); };
    }
    return () => { clearTimeout(retryTimer); hls?.destroy(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  const toggle = () => { const v = videoRef.current; if (!v) return; v.paused ? v.play().catch(() => {}) : v.pause(); };
  const toggleMute = () => { const v = videoRef.current; if (!v) return; v.muted = !v.muted; setMuted(v.muted); };
  const changeVol = (n: number) => { const v = videoRef.current; if (!v) return; v.volume = n; v.muted = n === 0; setVolume(n); setMuted(v.muted); };
  const fullscreen = () => {
    const el = wrapRef.current as HTMLElement & { webkitRequestFullscreen?: () => void };
    const v = videoRef.current as HTMLVideoElement & { webkitEnterFullscreen?: () => void };
    if (document.fullscreenElement) document.exitFullscreen();
    else if (el?.requestFullscreen) el.requestFullscreen();
    else if (v?.webkitEnterFullscreen) v.webkitEnterFullscreen();
  };
  const pip = async () => {
    const v = videoRef.current; if (!v) return;
    try { document.pictureInPictureElement ? await document.exitPictureInPicture() : await v.requestPictureInPicture(); } catch { /* unsupported */ }
  };
  const pipSupported = typeof document !== "undefined" && "pictureInPictureEnabled" in document && document.pictureInPictureEnabled;

  return (
    <div ref={wrapRef} className={`relative bg-background group ${className ?? ""}`}>
      <video
        ref={videoRef}
        poster={poster || undefined}
        className="w-full h-full object-contain"
        muted
        playsInline
        autoPlay={autoPlay}
        onPlay={() => setPlaying(true)}
        onPlaying={() => onPlaying?.()}
        onPause={() => setPlaying(false)}
        onEnded={() => onEnded?.()}
        onClick={toggle}
      />
      {muted && (
        <button onClick={toggleMute} className="absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-full bg-background/80 text-foreground text-xs font-semibold flex items-center gap-1.5 backdrop-blur">
          <VolumeX className="w-4 h-4" /> Tap to unmute
        </button>
      )}
      <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-background/90 to-transparent flex items-center gap-3 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
        <button onClick={toggle} aria-label={playing ? "Pause" : "Play"} className="text-foreground">
          {playing ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
        </button>
        <button onClick={toggleMute} aria-label={muted ? "Unmute" : "Mute"} className="text-foreground">
          {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
        <input type="range" min={0} max={1} step={0.05} value={muted ? 0 : volume} onChange={(e) => changeVol(Number(e.target.value))} className="w-20 accent-primary" aria-label="Volume" />
        {live && <span className="ml-1 px-2 py-0.5 rounded bg-destructive text-destructive-foreground text-[11px] font-bold">● LIVE</span>}
        <div className="flex-1" />
        {pipSupported && <button onClick={pip} aria-label="Picture in picture" className="text-foreground"><PictureInPicture2 className="w-5 h-5" /></button>}
        <button onClick={fullscreen} aria-label="Full screen" className="text-foreground"><Maximize className="w-5 h-5" /></button>
      </div>
    </div>
  );
};
