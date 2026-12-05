import { RefObject, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, Heart, ListVideo, Minimize2, Play, Share2, SkipBack, SkipForward, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useFavorites } from "@/hooks/useFavorites";
import { usePlayQueue } from "@/hooks/usePlayQueue";
import VideoComments from "@/components/VideoComments";
import { ChannelFollowBar } from "@/components/channel/ChannelFollowBar";
import { cn } from "@/lib/utils";

export interface YouTubeWatchVideo {
  id: string;
  title: string;
  thumbnail_url: string | null;
  duration: string | null;
  view_count: number | null;
  category: string;
  description: string | null;
  video_url: string | null;
  created_at: string;
  channel_id?: string | null;
}

interface YouTubeWatchViewProps {
  video: YouTubeWatchVideo;
  relatedVideos: YouTubeWatchVideo[];
  routeId: string;
  onMinimize: () => void;
  iframeRef: RefObject<HTMLIFrameElement | null>;
  registerYouTubeListener: () => void;
}

const getYouTubeVideoId = (url: string): string | null => {
  if (!url) return null;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
    /youtube\.com\/shorts\/([^&\n?#]+)/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
};

const isYouTubeUrl = (url: string) => url.includes("youtube.com") || url.includes("youtu.be");

export function YouTubeWatchView({ video, relatedVideos, routeId, onMinimize, iframeRef, registerYouTubeListener }: YouTubeWatchViewProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isFavorite, toggleFavorite } = useFavorites();
  const queue = usePlayQueue();
  const [showDescription, setShowDescription] = useState(false);
  const videoUrl = video.video_url || "";
  const youtubeId = isYouTubeUrl(videoUrl) ? getYouTubeVideoId(videoUrl) : null;
  const favorite = isFavorite(routeId);
  const formattedDate = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" }).format(new Date(video.created_at));
  const actionClass = "flex h-9 shrink-0 items-center gap-2 rounded-full bg-secondary px-4 text-sm font-medium transition-colors hover:bg-muted";

  const handleFavorite = () => {
    if (!user) {
      toast.error("Please sign in to add favorites");
      navigate("/auth");
      return;
    }
    toggleFavorite({
      video_id: routeId,
      video_title: video.title,
      video_thumbnail: video.thumbnail_url || undefined,
      video_duration: video.duration || undefined,
    });
    toast.success(favorite ? "Removed from favorites" : "Added to favorites");
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/watch/${routeId}`;
    if (navigator.share) {
      await navigator.share({ title: video.title, url }).catch(() => undefined);
    } else {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied to clipboard");
    }
  };

  const handleDownload = () => {
    if (!user) {
      toast.error("Please sign in to download videos");
      navigate("/auth");
      return;
    }
    if (youtubeId) {
      toast.info("YouTube videos cannot be downloaded directly");
      return;
    }
    if (!videoUrl) {
      toast.error("No video available for download");
      return;
    }
    const link = document.createElement("a");
    link.href = videoUrl;
    link.download = `${video.title}.mp4`;
    link.target = "_blank";
        link.rel = "noopener";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Download started");
  };

  const openRelated = (related: YouTubeWatchVideo) => {
    navigate(`/watch/${related.id}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="mx-auto max-w-[1800px] md:px-6 md:py-5">
      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_390px]">
        <main className="min-w-0">
          <div className="relative aspect-video overflow-hidden bg-secondary md:rounded-xl">
            <button type="button" onClick={onMinimize} aria-label="Minimize video" className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-background/60 backdrop-blur transition-colors hover:bg-background/80">
              <Minimize2 className="h-5 w-5" />
            </button>
            {youtubeId ? (
              <iframe
                ref={iframeRef}
                key={youtubeId}
                src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&rel=0&modestbranding=1&enablejsapi=1`}
                title={video.title}
                className="h-full w-full"
                onLoad={registerYouTubeListener}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            ) : videoUrl ? (
              <video
                src={videoUrl}
                poster={video.thumbnail_url || undefined}
                className="h-full w-full object-contain"
                controls
                autoPlay
                controlsList="nodownload"
                playsInline
                preload="metadata"
                onEnded={() => queue.next && queue.playNext()}
              />
            ) : (
              <div className="flex h-full items-center justify-center text-muted-foreground"><Play className="mr-2 h-6 w-6" /> No video available</div>
            )}
          </div>

          <div className="px-3 md:px-0">
            <h1 className="mt-4 text-lg font-semibold leading-7 md:text-xl">{video.title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{video.view_count || 0} views · {formattedDate}</p>

            <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground">S</span>
                <div className="min-w-0">
                  <p className="truncate font-semibold">SONI TV</p>
                  <p className="text-xs capitalize text-muted-foreground">{video.category}</p>
                </div>
              </div>
              <div className="scrollbar-hide flex gap-2 overflow-x-auto pb-1">
                <button type="button" onClick={handleFavorite} className={cn(actionClass, favorite && "text-primary")}>
                  <Heart className={cn("h-4 w-4", favorite && "fill-current")} /> {favorite ? "Saved" : "Save"}
                </button>
                <button type="button" onClick={handleShare} className={actionClass}><Share2 className="h-4 w-4" /> Share</button>
                <button type="button" onClick={handleDownload} className={actionClass}><Download className="h-4 w-4" /> Download</button>
              </div>
            </div>

            {video.channel_id && <div className="mt-4"><ChannelFollowBar channelId={video.channel_id} /></div>}

            <button type="button" onClick={() => setShowDescription((value) => !value)} className="mt-5 block w-full rounded-xl bg-secondary/70 p-4 text-left transition-colors hover:bg-secondary">
              <p className="text-sm font-semibold">{video.duration || "Video"} · {formattedDate}</p>
              <p className={cn("mt-2 whitespace-pre-wrap text-sm leading-6 text-foreground/90", !showDescription && "line-clamp-2")}>
                {video.description || "Watch this video on SONI TV — Your Culture, Your Stories."}
              </p>
              <span className="mt-2 inline-block text-sm font-semibold">{showDescription ? "Show less" : "...more"}</span>
            </button>

            {queue.hasQueue && (
              <section className="mt-6 rounded-xl border border-border p-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-xs text-muted-foreground"><ListVideo className="h-4 w-4" /> Playing from</p>
                    <p className="truncate text-sm font-semibold">{queue.sourceTitle || "Queue"} · {queue.currentIndex + 1}/{queue.items.length}</p>
                  </div>
                  <div className="flex gap-1">
                    <button type="button" aria-label="Previous video" disabled={queue.currentIndex <= 0} onClick={queue.playPrev} className="rounded-full p-2 hover:bg-secondary disabled:opacity-40"><SkipBack className="h-4 w-4" /></button>
                    <button type="button" aria-label="Next video" disabled={!queue.next} onClick={queue.playNext} className="rounded-full p-2 hover:bg-secondary disabled:opacity-40"><SkipForward className="h-4 w-4" /></button>
                    <button type="button" aria-label="Clear queue" onClick={queue.clearQueue} className="rounded-full p-2 hover:bg-secondary"><X className="h-4 w-4" /></button>
                  </div>
                </div>
              </section>
            )}

            {!routeId.startsWith("yt-") && video.id && <div className="mt-6"><VideoComments videoId={video.id} /></div>}
          </div>
        </main>

        <aside className="min-w-0 px-3 md:px-0">
          <h2 className="mb-3 text-base font-semibold">Related videos</h2>
          {relatedVideos.length ? relatedVideos.map((related) => {
            const relatedYoutubeId = related.video_url && isYouTubeUrl(related.video_url) ? getYouTubeVideoId(related.video_url) : null;
            const thumbnail = related.thumbnail_url || (relatedYoutubeId ? `https://img.youtube.com/vi/${relatedYoutubeId}/mqdefault.jpg` : null);
            return (
              <button type="button" key={related.id} onClick={() => openRelated(related)} className="group mb-3 flex w-full gap-2 text-left">
                <div className="relative aspect-video w-40 shrink-0 overflow-hidden rounded-lg bg-secondary sm:w-48 xl:w-40 2xl:w-48">
                  {thumbnail ? <img src={thumbnail} alt={related.title} loading="lazy" className="h-full w-full object-cover transition-transform group-hover:scale-105" /> : <div className="flex h-full items-center justify-center"><Play className="h-6 w-6 text-muted-foreground" /></div>}
                  {related.duration && <span className="absolute bottom-1 right-1 rounded bg-background/90 px-1 py-0.5 text-[10px]">{related.duration}</span>}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="line-clamp-2 text-sm font-semibold leading-5">{related.title}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">SONI TV</p>
                  <p className="text-xs text-muted-foreground">{related.view_count || 0} views</p>
                </div>
              </button>
            );
          }) : <p className="text-sm text-muted-foreground">No related videos yet.</p>}
        </aside>
      </div>
    </div>
  );
}
