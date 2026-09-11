import { ChevronRight } from "lucide-react";
import { Video } from "@/data/mockContent";
import { VideoCard } from "./VideoCard";
import { useNavigate } from "react-router-dom";

// Helper to determine the correct route for a video
const getVideoRoute = (video: Video): string => {
  if (video.isLive || video.category === 'live') {
    return `/live/${video.id}`;
  }
  return `/watch/${video.id}`;
};

interface ContentRowProps {
  title: string;
  subtitle?: string;
  videos: Video[];
  variant?: "default" | "large";
  showViewAll?: boolean;
}

export function ContentRow({
  title,
  subtitle,
  videos,
  variant = "default",
  showViewAll = true,
}: ContentRowProps) {
  const navigate = useNavigate();

  return (
    <section className="py-4">
      <div className="flex items-end justify-between px-4 mb-3">
        <div>
          <h2 className="text-lg font-bold text-foreground">{title}</h2>
          {subtitle && (
            <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
          )}
        </div>
        {showViewAll && (
          <button className="flex items-center gap-1 text-primary text-sm font-medium hover:gap-2 transition-all">
            View all
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex gap-4 overflow-x-auto px-4 pb-3 scrollbar-hide">
        {videos.map((video, index) => (
          <div
            key={video.id}
            className={`animate-fade-up flex-shrink-0 ${variant === "large" ? "" : "w-44 sm:w-56 md:w-64 lg:w-72"}`}
            style={{ animationDelay: `${index * 80}ms` }}
          >
            <VideoCard
              video={video}
              variant={variant}
              onClick={() => navigate(getVideoRoute(video))}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
