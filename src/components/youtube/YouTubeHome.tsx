import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Film, Play } from "lucide-react";
import type { Video } from "@/data/mockContent";
import { VideoCard } from "@/components/VideoCard";
import { useLiveSettings } from "@/hooks/useSoniLive";
import { cn } from "@/lib/utils";

const categories = [
  { id: "all", label: "All" },
  { id: "live", label: "Live TV" },
  { id: "music", label: "Music" },
  { id: "movies", label: "Movies" },
  { id: "culture", label: "Culture" },
  { id: "religion", label: "Religion" },
  { id: "education", label: "Education" },
  { id: "community", label: "Community" },
  { id: "histories", label: "History" },
  { id: "kids", label: "Kids" },
];

interface YouTubeHomeProps {
  videos: Video[];
  liveStreams: Video[];
  loading: boolean;
  onOpen: (video: Video) => void;
}

export function YouTubeHome({ videos, liveStreams, loading, onOpen }: YouTubeHomeProps) {
  const [active, setActive] = useState("all");
  const [visibleCount, setVisibleCount] = useState(24);
  const navigate = useNavigate();
  const { settings } = useLiveSettings();
  const isLive = settings?.status === "live";

  const filtered = useMemo(() => {
    if (active === "all") return videos;
    if (active === "live") return liveStreams;
    return videos.filter((video) => video.category.toLowerCase() === active);
  }, [active, videos, liveStreams]);

  useEffect(() => setVisibleCount(24), [active]);

  const showSoniLive = active === "all" || active === "live";

  return (
    <div>
      <div className="sticky top-14 z-20 border-b border-border/50 bg-background/95 backdrop-blur-md">
        <div className="scrollbar-hide flex gap-2 overflow-x-auto px-3 py-3 md:px-6">
          {categories.map((category) => (
            <button
              type="button"
              key={category.id}
              onClick={() => setActive(category.id)}
              className={cn(
                "shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                active === category.id
                  ? "bg-foreground text-background"
                  : "bg-secondary text-foreground hover:bg-muted",
              )}
            >
              {category.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-[2200px] pb-8 pt-4 sm:px-3 md:px-6 md:pt-6">
        {loading ? (
          <div className="grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className="animate-pulse px-0 sm:px-0">
                <div className="aspect-video bg-secondary sm:rounded-xl" />
                <div className="mt-3 flex gap-3 px-3 sm:px-0">
                  <div className="h-9 w-9 rounded-full bg-secondary" />
                  <div className="flex-1 space-y-2"><div className="h-4 rounded bg-secondary" /><div className="h-3 w-2/3 rounded bg-secondary" /></div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {showSoniLive && (
              <button type="button" onClick={() => navigate("/soni-live/watch")} className="group text-left">
                <div className="relative aspect-video overflow-hidden bg-secondary sm:rounded-xl">
                  {settings?.thumbnail_url ? (
                    <img src={settings.thumbnail_url} alt={settings.title || "Soninke TV Live"} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                  ) : (
                    <div className="flex h-full items-center justify-center"><Play className="h-12 w-12 text-muted-foreground" /></div>
                  )}
                  <span className={cn("absolute bottom-2 right-2 rounded px-1.5 py-0.5 text-xs font-medium", isLive ? "bg-primary text-primary-foreground" : "bg-background/90 text-foreground")}>
                    {isLive ? "LIVE" : "OFFLINE"}
                  </span>
                </div>
                <div className="mt-3 flex gap-3 px-3 sm:px-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">S</span>
                  <div className="min-w-0">
                    <h2 className="line-clamp-2 text-sm font-semibold leading-5">{settings?.title || "Soninke TV Live"}</h2>
                    <p className="mt-1 text-xs text-muted-foreground">SONI TV</p>
                    <p className="text-xs text-muted-foreground">{isLive ? "Broadcasting now" : "Currently offline"}</p>
                  </div>
                </div>
              </button>
            )}

            {filtered.slice(0, visibleCount).map((video) => (
              <div key={video.id} className="youtube-video-card sm:px-0">
                <VideoCard video={video} variant="youtube" onClick={() => onOpen(video)} />
              </div>
            ))}
          </div>
        )}

        {!loading && visibleCount < filtered.length && (
          <div className="flex justify-center px-4 py-8">
            <button type="button" onClick={() => setVisibleCount((count) => count + 24)} className="rounded-full bg-secondary px-6 py-2.5 text-sm font-medium transition-colors hover:bg-muted">
              Load more videos
            </button>
          </div>
        )}

        {!loading && filtered.length === 0 && !showSoniLive && (
          <div className="flex flex-col items-center px-4 py-20 text-center">
            <Film className="mb-4 h-12 w-12 text-muted-foreground" />
            <h2 className="font-semibold">No videos in this category yet</h2>
            <p className="mt-1 text-sm text-muted-foreground">Try another category or explore all videos.</p>
            <button type="button" onClick={() => setActive("all")} className="mt-5 rounded-full bg-secondary px-5 py-2 text-sm font-medium hover:bg-muted">Show all videos</button>
          </div>
        )}
      </div>
    </div>
  );
}
