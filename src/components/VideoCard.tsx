import { Play, Clock, Eye, Star, Crown, MoreVertical, Heart, Share2, Download, Plus, Check } from "lucide-react";
import { Video } from "@/data/mockContent";
import { cn } from "@/lib/utils";
import { useFavorites } from "@/hooks/useFavorites";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Helper function to extract YouTube video ID
const getYouTubeVideoId = (url: string): string | null => {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  return match && match[2].length === 11 ? match[2] : null;
};

// Helper function to check if URL is YouTube
const isYouTubeUrl = (url: string): boolean => {
  return url.includes('youtube.com') || url.includes('youtu.be');
};

// Helper function to get YouTube thumbnail
const getYouTubeThumbnail = (videoUrl: string): string | null => {
  const videoId = getYouTubeVideoId(videoUrl);
  return videoId ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` : null;
};

// Helper function to get thumbnail with YouTube fallback
const getThumbnail = (video: Video): string | null => {
  if (video.thumbnail) return video.thumbnail;
  if (video.videoUrl) {
    const ytThumbnail = getYouTubeThumbnail(video.videoUrl);
    if (ytThumbnail) return ytThumbnail;
  }
  return null;
};

interface VideoCardProps {
  video: Video;
  variant?: "default" | "large" | "horizontal" | "youtube";
  onClick?: () => void;
}

export function VideoCard({ video, variant = "default", onClick }: VideoCardProps) {
  const thumbnail = getThumbnail(video);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isFavorite, toggleFavorite } = useFavorites();

  const isInFavorites = isFavorite(video.id);

  const handleFavorite = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) {
      toast.error("Please sign in to add favorites");
      navigate("/auth");
      return;
    }
    const ytId = video.videoUrl && isYouTubeUrl(video.videoUrl) 
      ? getYouTubeVideoId(video.videoUrl) 
      : null;
    const thumbUrl = video.thumbnail || 
      (ytId ? `https://img.youtube.com/vi/${ytId}/mqdefault.jpg` : undefined);
    
    toggleFavorite({
      video_id: video.id,
      video_title: video.title,
      video_thumbnail: thumbUrl,
      video_duration: video.duration,
    });
    toast.success(isInFavorites ? "Removed from favorites" : "Added to favorites");
  };

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = `${window.location.origin}/watch/${video.id}`;
    if (navigator.share) {
      navigator.share({
        title: video.title,
        url: url,
      });
    } else {
      navigator.clipboard.writeText(url);
      toast.success("Link copied to clipboard!");
    }
  };

  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) {
      toast.error("Please sign in to download videos");
      navigate("/auth");
      return;
    }
    if (video.videoUrl && isYouTubeUrl(video.videoUrl)) {
      toast.info("YouTube videos cannot be downloaded directly");
    } else if (video.videoUrl) {
      const link = document.createElement('a');
      link.href = video.videoUrl;
      link.download = `${video.title}.mp4`;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Download started!");
    } else {
      toast.error("No video available for download");
    }
  };

  const handleAddToList = (e: React.MouseEvent) => {
    e.stopPropagation();
    handleFavorite(e);
  };

  // YouTube-style card (full width, horizontal on mobile)
  if (variant === "youtube") {
    return (
      <div
        onClick={onClick}
        className="group cursor-pointer transition-all duration-300 hover:opacity-90"
      >
        {/* Thumbnail */}
        <div className="relative w-full aspect-video overflow-hidden rounded-xl bg-muted">
          {thumbnail ? (
            <img
              src={thumbnail}
              alt={video.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : video.videoUrl ? (
            <video
              src={video.videoUrl}
              className="w-full h-full object-cover"
              muted
              preload="metadata"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-muted to-muted/50">
              <Play className="w-12 h-12 text-muted-foreground" />
            </div>
          )}
          
          {/* Duration badge */}
          {!video.isLive && video.duration && (
            <div className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-background/90 text-foreground text-xs font-medium rounded">
              {video.duration}
            </div>
          )}

          {/* Live badge */}
          {video.isLive && (
            <div className="absolute bottom-2 left-2 px-2 py-0.5 bg-destructive text-destructive-foreground text-xs font-bold rounded-sm animate-pulse">
              LIVE
            </div>
          )}

          {/* Hover play overlay */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-background/20">
            <div className="w-14 h-14 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center">
              <Play className="w-6 h-6 text-foreground fill-current ml-1" />
            </div>
          </div>
        </div>

        {/* Info section - YouTube style */}
        <div className="flex gap-3 mt-3">
          {/* Channel avatar placeholder */}
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary to-accent flex-shrink-0 flex items-center justify-center">
            <span className="text-xs font-bold text-primary-foreground">
              {video.title?.charAt(0)?.toUpperCase() || 'S'}
            </span>
          </div>

          {/* Title and meta */}
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-sm text-foreground line-clamp-2 leading-tight group-hover:text-primary transition-colors">
              {video.title}
            </h3>
            <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
              <span>Soninke TV</span>
              <span>•</span>
              <span>{video.views} views</span>
            </div>
          </div>

          {/* More options */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button 
                className="flex-shrink-0 p-1 rounded-full hover:bg-muted transition-colors"
                onClick={(e) => e.stopPropagation()}
              >
                <MoreVertical className="w-5 h-5 text-muted-foreground" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem onClick={handleAddToList}>
                {isInFavorites ? <Check className="w-4 h-4 mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
                {isInFavorites ? 'Remove from list' : 'Add to My List'}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleFavorite}>
                <Heart className={`w-4 h-4 mr-2 ${isInFavorites ? 'fill-current text-destructive' : ''}`} />
                {isInFavorites ? 'Unlike' : 'Like'}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleDownload}>
                <Download className="w-4 h-4 mr-2" />
                Download
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    );
  }

  if (variant === "horizontal") {
    return (
      <div
        onClick={onClick}
        className="group flex gap-3 p-2 rounded-xl cursor-pointer transition-all duration-300 hover:bg-muted/50"
      >
        <div className="relative w-40 sm:w-52 md:w-64 aspect-video flex-shrink-0 overflow-hidden rounded-lg bg-muted">
          {thumbnail ? (
            <img
              src={thumbnail}
              alt={video.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
            />
          ) : video.videoUrl ? (
            <video
              src={video.videoUrl}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              muted
              preload="metadata"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Play className="w-6 h-6 text-muted-foreground" />
            </div>
          )}
          {video.isLive ? (
            <div className="absolute bottom-1 left-1 px-1.5 py-0.5 bg-destructive text-destructive-foreground text-[10px] font-bold rounded animate-pulse">
              LIVE
            </div>
          ) : (
            <div className="absolute bottom-1 right-1 px-1.5 py-0.5 bg-background/80 backdrop-blur-sm text-foreground text-[10px] font-medium rounded">
              {video.duration}
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0 py-0.5">
          <h4 className="font-semibold text-sm text-foreground line-clamp-2 group-hover:text-primary transition-colors">
            {video.title}
          </h4>
          <p className="text-xs text-muted-foreground mt-1">Soninke TV</p>
          <div className="flex items-center gap-2 mt-1 text-muted-foreground text-xs">
            <span>{video.views} views</span>
          </div>
        </div>
      </div>
    );
  }

  // Large variant - for featured/trending
  if (variant === "large") {
    return (
      <div
        onClick={onClick}
        className="group relative flex-shrink-0 w-72 sm:w-80 md:w-96 lg:w-[28rem] cursor-pointer rounded-xl overflow-hidden transition-all duration-300 hover:scale-[1.02] hover:shadow-xl"
      >
        <div className="relative aspect-video overflow-hidden bg-muted">
          {thumbnail ? (
            <img
              src={thumbnail}
              alt={video.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
            />
          ) : video.videoUrl ? (
            <video
              src={video.videoUrl}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              muted
              preload="metadata"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Play className="w-10 h-10 text-muted-foreground" />
            </div>
          )}
          
          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent opacity-80" />
          
          {/* Play button on hover */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300">
            <div className="w-14 h-14 rounded-full bg-primary/90 flex items-center justify-center shadow-lg transform scale-75 group-hover:scale-100 transition-transform">
              <Play className="w-6 h-6 text-primary-foreground fill-current ml-0.5" />
            </div>
          </div>

          {/* Badges */}
          <div className="absolute top-3 left-3 flex flex-col gap-1.5">
            {video.isLive && (
              <div className="px-2 py-1 bg-destructive text-destructive-foreground text-xs font-bold rounded animate-pulse">
                LIVE
              </div>
            )}
            {video.isNew && (
              <div className="px-2 py-1 bg-primary text-primary-foreground text-xs font-bold rounded">
                NEW
              </div>
            )}
            {video.isPremium && (
              <div className="px-2 py-1 bg-accent text-accent-foreground text-xs font-bold rounded flex items-center gap-1">
                <Crown className="w-3 h-3" />
                PREMIUM
              </div>
            )}
          </div>

          {/* Duration */}
          {!video.isLive && (
            <div className="absolute bottom-3 right-3 px-2 py-1 bg-background/80 backdrop-blur-sm text-foreground text-xs font-medium rounded flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {video.duration}
            </div>
          )}

          {/* Bottom info overlay */}
          <div className="absolute bottom-0 left-0 right-0 p-4">
            <h3 className="font-bold text-foreground line-clamp-2 group-hover:text-primary transition-colors">
              {video.title}
            </h3>
            <div className="flex items-center gap-3 mt-2 text-muted-foreground text-xs">
              <span className="flex items-center gap-1">
                <Eye className="w-3.5 h-3.5" />
                {video.views}
              </span>
              {video.rating && (
                <span className="flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-accent text-accent" />
                  {video.rating}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Default compact card
  return (
    <div
      onClick={onClick}
      className="group cursor-pointer transition-all duration-300"
    >
      {/* Thumbnail */}
      <div className="relative w-full aspect-video overflow-hidden rounded-xl bg-muted">
        {thumbnail ? (
          <img
            src={thumbnail}
            alt={video.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : video.videoUrl ? (
          <video
            src={video.videoUrl}
            className="w-full h-full object-cover"
            muted
            preload="metadata"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-muted to-muted/50">
            <Play className="w-8 h-8 text-muted-foreground" />
          </div>
        )}
        
        {/* Duration badge */}
        {!video.isLive && video.duration && (
          <div className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 bg-background/90 text-foreground text-[10px] font-medium rounded">
            {video.duration}
          </div>
        )}

        {/* Live badge */}
        {video.isLive && (
          <div className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 bg-destructive text-destructive-foreground text-[10px] font-bold rounded animate-pulse">
            LIVE
          </div>
        )}

        {/* New badge */}
        {video.isNew && (
          <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 bg-primary text-primary-foreground text-[10px] font-bold rounded">
            NEW
          </div>
        )}

        {/* Hover overlay */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-background/30">
          <div className="w-10 h-10 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center">
            <Play className="w-4 h-4 text-foreground fill-current ml-0.5" />
          </div>
        </div>
      </div>

      {/* Info section */}
      <div className="mt-2 px-0.5">
        <h3 className="font-medium text-sm text-foreground line-clamp-2 leading-tight group-hover:text-primary transition-colors">
          {video.title}
        </h3>
        <div className="flex items-center gap-1.5 mt-1 text-xs text-muted-foreground">
          <span>{video.views} views</span>
        </div>
      </div>
    </div>
  );
}
