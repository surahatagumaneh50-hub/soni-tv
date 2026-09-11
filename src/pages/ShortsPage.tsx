import { useNavigate } from "react-router-dom";
import { useState, useEffect, useRef, useCallback } from "react";
import { Heart, MessageCircle, Share2, Star, Play, Pause, Volume2, VolumeX, ChevronUp, ChevronDown, ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useFavorites } from "@/hooks/useFavorites";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import ShortComments from "@/components/shorts/ShortComments";

interface Short {
  id: string;
  title: string;
  description: string | null;
  video_url: string;
  thumbnail_url: string | null;
  category: string | null;
  creator_name: string | null;
  duration_seconds: number | null;
  view_count: number | null;
  like_count: number | null;
  share_count: number | null;
  is_kids_safe: boolean | null;
}

function ShortVideoCard({
  short,
  isActive,
  isMuted,
  onToggleMute,
  onOpenComments,
}: {
  short: Short;
  isActive: boolean;
  isMuted: boolean;
  onToggleMute: () => void;
  onOpenComments: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(short.like_count || 0);
  const { user } = useAuth();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { toast } = useToast();
  const [showPlayIcon, setShowPlayIcon] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (isActive) {
      video.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
      // Track view - fire and forget
      supabase.from("shorts").update({ view_count: (short.view_count || 0) + 1 }).eq("id", short.id).then(() => {});
    } else {
      video.pause();
      video.currentTime = 0;
      setIsPlaying(false);
    }
  }, [isActive, short.id]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
    }
  }, [isMuted]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play();
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
    }
    setShowPlayIcon(true);
    setTimeout(() => setShowPlayIcon(false), 600);
  };

  const handleLike = async () => {
    if (!user) {
      toast({ title: "Sign in to like", variant: "destructive" });
      return;
    }
    setLiked(!liked);
    setLikeCount((prev) => (liked ? prev - 1 : prev + 1));
  };

  const handleShare = async (platform: string) => {
    const url = `${window.location.origin}/shorts?v=${short.id}`;
    const text = `Watch "${short.title}" on Soninke TV!`;
    
    const shareUrls: Record<string, string> = {
      whatsapp: `https://wa.me/?text=${encodeURIComponent(text + " " + url)}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
      instagram: url,
    };

    if (platform === "copy") {
      await navigator.clipboard.writeText(url);
      toast({ title: "Link copied!" });
    } else {
      window.open(shareUrls[platform], "_blank");
    }
  };

  const handleSave = () => {
    if (!user) {
      toast({ title: "Sign in to save", variant: "destructive" });
      return;
    }
    toggleFavorite({
      video_id: short.id,
      video_title: short.title,
      video_thumbnail: short.thumbnail_url || undefined,
    });
  };

  const isYouTube = short.video_url.includes("youtube.com") || short.video_url.includes("youtu.be");
  const getYouTubeId = (url: string) => {
    const match = url.match(/(?:youtu\.be\/|v=)([^&\s]+)/);
    return match ? match[1] : "";
  };

  return (
    <div className="relative w-full h-full snap-start snap-always flex-shrink-0 bg-black">
      {isYouTube ? (
        <iframe
          src={`https://www.youtube.com/embed/${getYouTubeId(short.video_url)}?autoplay=${isActive ? 1 : 0}&mute=${isMuted ? 1 : 0}&loop=1&playlist=${getYouTubeId(short.video_url)}&controls=0&modestbranding=1&playsinline=1`}
          className="absolute inset-0 w-full h-full object-cover"
          allow="autoplay; encrypted-media"
          allowFullScreen
        />
      ) : (
        <video
          ref={videoRef}
          src={short.video_url}
          poster={short.thumbnail_url || undefined}
          className="absolute inset-0 w-full h-full object-cover"
          loop
          playsInline
          muted={isMuted}
          onClick={togglePlay}
        />
      )}

      {/* Play/Pause overlay */}
      {showPlayIcon && (
        <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
          <div className="bg-black/40 rounded-full p-4 animate-in zoom-in-50 fade-in duration-200">
            {isPlaying ? <Pause className="w-12 h-12 text-white" /> : <Play className="w-12 h-12 text-white fill-white" />}
          </div>
        </div>
      )}

      {/* Click to play area */}
      {!isYouTube && (
        <div className="absolute inset-0 z-[5]" onClick={togglePlay} />
      )}

      {/* Right side controls */}
      <div className="absolute right-3 bottom-32 z-20 flex flex-col items-center gap-4">
        {/* Navigation arrows */}
        <div className="flex flex-col items-center gap-1 mb-2">
          <button onClick={(e) => { e.stopPropagation(); const container = document.querySelector('[data-shorts-container]'); if (container) { const idx = Math.max(0, Math.round(container.scrollTop / container.clientHeight) - 1); container.scrollTo({ top: idx * container.clientHeight, behavior: 'smooth' }); }}} className="p-2 rounded-full bg-black/30 backdrop-blur-sm">
            <ChevronUp className="w-5 h-5 text-white" />
          </button>
          <button onClick={(e) => { e.stopPropagation(); const container = document.querySelector('[data-shorts-container]'); if (container) { const idx = Math.min(container.children.length - 1, Math.round(container.scrollTop / container.clientHeight) + 1); container.scrollTo({ top: idx * container.clientHeight, behavior: 'smooth' }); }}} className="p-2 rounded-full bg-black/30 backdrop-blur-sm">
            <ChevronDown className="w-5 h-5 text-white" />
          </button>
        </div>
        <button onClick={handleLike} className="flex flex-col items-center gap-1">
          <div className={cn("p-2.5 rounded-full bg-black/30 backdrop-blur-sm transition-all", liked && "bg-red-500/30")}>
            <Heart className={cn("w-6 h-6 text-white transition-all", liked && "fill-red-500 text-red-500 scale-110")} />
          </div>
          <span className="text-white text-xs font-medium drop-shadow">{likeCount}</span>
        </button>

        <button onClick={onOpenComments} className="flex flex-col items-center gap-1">
          <div className="p-2.5 rounded-full bg-black/30 backdrop-blur-sm">
            <MessageCircle className="w-6 h-6 text-white" />
          </div>
          <span className="text-white text-xs font-medium drop-shadow">💬</span>
        </button>

        <button onClick={() => handleShare("whatsapp")} className="flex flex-col items-center gap-1">
          <div className="p-2.5 rounded-full bg-black/30 backdrop-blur-sm">
            <Share2 className="w-6 h-6 text-white" />
          </div>
          <span className="text-white text-xs font-medium drop-shadow">{short.share_count || 0}</span>
        </button>

        <button onClick={handleSave} className="flex flex-col items-center gap-1">
          <div className={cn("p-2.5 rounded-full bg-black/30 backdrop-blur-sm", isFavorite(short.id) && "bg-accent/30")}>
            <Star className={cn("w-6 h-6 text-white", isFavorite(short.id) && "fill-accent text-accent")} />
          </div>
        </button>

        <button onClick={onToggleMute} className="flex flex-col items-center gap-1">
          <div className="p-2.5 rounded-full bg-black/30 backdrop-blur-sm">
            {isMuted ? <VolumeX className="w-6 h-6 text-white" /> : <Volume2 className="w-6 h-6 text-white" />}
          </div>
        </button>
      </div>

      {/* Bottom info */}
      <div className="absolute bottom-20 left-0 right-16 z-20 px-4">
        <h3 className="text-white font-bold text-base drop-shadow-lg line-clamp-2">{short.title}</h3>
        {short.creator_name && (
          <p className="text-white/80 text-sm mt-1 drop-shadow">@{short.creator_name}</p>
        )}
        {short.category && (
          <Badge variant="secondary" className="mt-2 bg-white/20 text-white border-0 text-xs">
            {short.category}
          </Badge>
        )}
      </div>

      {/* Gradient overlays */}
      <div className="absolute bottom-0 left-0 right-0 h-48 bg-gradient-to-t from-black/80 to-transparent pointer-events-none z-10" />
      <div className="absolute top-0 left-0 right-0 h-24 bg-gradient-to-b from-black/40 to-transparent pointer-events-none z-10" />
    </div>
  );
}

export default function ShortsPage() {
  const navigate = useNavigate();
  const [shorts, setShorts] = useState<Short[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [loading, setLoading] = useState(true);
  const [commentsShortId, setCommentsShortId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchShorts = async () => {
      const { data, error } = await supabase
        .from("shorts")
        .select("*")
        .eq("is_visible", true)
        .order("created_at", { ascending: false })
        .limit(50);

      if (!error && data) {
        // Shuffle for variety
        const shuffled = [...data].sort(() => Math.random() - 0.5);
        setShorts(shuffled);
      }
      setLoading(false);
    };
    fetchShorts();
  }, []);

  const handleScroll = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const index = Math.round(container.scrollTop / container.clientHeight);
    setActiveIndex(index);
  }, []);

  const scrollTo = (direction: "up" | "down") => {
    const container = containerRef.current;
    if (!container) return;
    const newIndex = direction === "up" ? Math.max(0, activeIndex - 1) : Math.min(shorts.length - 1, activeIndex + 1);
    container.scrollTo({ top: newIndex * container.clientHeight, behavior: "smooth" });
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black flex items-center justify-center z-50">
        <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (shorts.length === 0) {
    return (
      <div className="fixed inset-0 bg-black flex flex-col items-center justify-center z-50 text-white gap-4 pb-20">
        <Play className="w-16 h-16 text-primary" />
        <h2 className="text-xl font-bold">No Shorts Yet</h2>
        <p className="text-white/60 text-sm">Short videos will appear here soon!</p>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black z-40">
      {/* Header with back button */}
      <div className="absolute top-0 left-0 right-0 z-30 px-4 pt-3 pb-2 flex items-center gap-3">
        <button onClick={() => navigate("/")} className="p-2 rounded-full bg-black/30 backdrop-blur-sm">
          <ArrowLeft className="w-5 h-5 text-white" />
        </button>
        <h1 className="text-white font-bold text-lg drop-shadow-lg">Soninke Shorts</h1>
      </div>

      {/* Video feed */}
      <div
        ref={containerRef}
        data-shorts-container
        onScroll={handleScroll}
        className="h-full w-full overflow-y-scroll snap-y snap-mandatory scrollbar-hide"
        style={{ scrollSnapType: "y mandatory" }}
      >
        {shorts.map((short, index) => (
          <div key={short.id} className="h-full w-full" style={{ height: "100dvh" }}>
            <ShortVideoCard
              short={short}
              isActive={index === activeIndex}
              isMuted={isMuted}
              onToggleMute={() => setIsMuted(!isMuted)}
              onOpenComments={() => setCommentsShortId(short.id)}
            />
          </div>
        ))}
      </div>

      {commentsShortId && (
        <ShortComments
          shortId={commentsShortId}
          open={!!commentsShortId}
          onOpenChange={(open) => { if (!open) setCommentsShortId(null); }}
        />
      )}
    </div>
  );
}
