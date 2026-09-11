import { useState, useRef, useCallback, useEffect } from "react";
import { Play, Pause, X, Maximize2 } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { useMiniPlayer } from "@/hooks/useMiniPlayer";
import { cn } from "@/lib/utils";

const MINI_WIDTH = 280;
const MINI_HEIGHT = 158;
const MARGIN = 12;

export function MiniPlayer() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    currentVideo,
    isMinimized,
    isPlaying,
    videoRef,
    expand,
    close,
    togglePlay,
    setIsPlaying,
  } = useMiniPlayer();

  // Drag state
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, posX: 0, posY: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  // Reset position when minimized
  useEffect(() => {
    if (isMinimized) {
      setPos({
        x: window.innerWidth - MINI_WIDTH - MARGIN,
        y: window.innerHeight - MINI_HEIGHT - 100, // above bottom nav
      });
    }
  }, [isMinimized]);

  // Drag handlers
  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      setDragging(true);
      dragStart.current = { x: e.clientX, y: e.clientY, posX: pos.x, posY: pos.y };
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    },
    [pos]
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - dragStart.current.x;
      const dy = e.clientY - dragStart.current.y;
      const newX = Math.max(MARGIN, Math.min(window.innerWidth - MINI_WIDTH - MARGIN, dragStart.current.posX + dx));
      const newY = Math.max(MARGIN, Math.min(window.innerHeight - MINI_HEIGHT - MARGIN, dragStart.current.posY + dy));
      setPos({ x: newX, y: newY });
    },
    [dragging]
  );

  const onPointerUp = useCallback(() => {
    setDragging(false);
  }, []);

  if (!currentVideo || !isMinimized) return null;

  // Don't show mini player if we're on the watch page for this video
  const watchPath = currentVideo.id.startsWith("yt-")
    ? `/watch/${currentVideo.id}`
    : `/watch/${currentVideo.id}`;
  if (location.pathname === watchPath) return null;

  const handleExpand = () => {
    expand();
    navigate(watchPath);
  };

  const thumbnailUrl =
    currentVideo.thumbnail_url ||
    (currentVideo.youtubeId
      ? `https://img.youtube.com/vi/${currentVideo.youtubeId}/mqdefault.jpg`
      : undefined);

  return (
    <div
      ref={containerRef}
      className={cn(
        "fixed z-[60] rounded-xl overflow-hidden shadow-2xl border border-border bg-card",
        "transition-shadow duration-300",
        dragging ? "shadow-glow cursor-grabbing" : "cursor-grab"
      )}
      style={{
        width: MINI_WIDTH,
        height: MINI_HEIGHT,
        left: pos.x,
        top: pos.y,
        touchAction: "none",
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
    >
      {/* Video content */}
      <div className="relative w-full h-full bg-black">
        {currentVideo.isYouTube && currentVideo.youtubeId ? (
          <iframe
            src={`https://www.youtube.com/embed/${currentVideo.youtubeId}?autoplay=1&rel=0&playsinline=1`}
            title={currentVideo.title}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : currentVideo.video_url ? (
          <video
            ref={videoRef}
            src={currentVideo.video_url}
            className="w-full h-full object-cover"
            autoPlay
            playsInline
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
          />
        ) : thumbnailUrl ? (
          <img
            src={thumbnailUrl}
            alt={currentVideo.title}
            className="w-full h-full object-cover"
          />
        ) : null}

        {/* Overlay controls */}
        <div
          className="absolute inset-0 flex items-center justify-center gap-3"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Play/Pause */}
          <button
            className="w-9 h-9 rounded-full bg-background/70 backdrop-blur-sm flex items-center justify-center hover:bg-background/90 transition-colors"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              togglePlay();
            }}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 text-foreground" />
            ) : (
              <Play className="w-4 h-4 text-foreground ml-0.5" />
            )}
          </button>
        </div>

        {/* Top bar: title + close */}
        <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-2 py-1.5 bg-gradient-to-b from-black/60 to-transparent">
          <p className="text-[10px] text-white font-medium truncate flex-1 mr-2">
            {currentVideo.title}
          </p>
          <button
            className="w-6 h-6 rounded-full bg-background/50 backdrop-blur-sm flex items-center justify-center hover:bg-destructive/80 transition-colors"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              close();
            }}
          >
            <X className="w-3 h-3 text-white" />
          </button>
        </div>

        {/* Bottom bar: expand */}
        <div className="absolute bottom-0 left-0 right-0 flex items-center justify-end px-2 py-1.5 bg-gradient-to-t from-black/60 to-transparent">
          <button
            className="w-7 h-7 rounded-full bg-background/50 backdrop-blur-sm flex items-center justify-center hover:bg-primary/80 transition-colors"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              handleExpand();
            }}
          >
            <Maximize2 className="w-3.5 h-3.5 text-white" />
          </button>
        </div>
      </div>
    </div>
  );
}
