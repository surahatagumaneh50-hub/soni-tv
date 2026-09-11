import { Header } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { VideoCard } from "@/components/VideoCard";
import { Search, Film, SlidersHorizontal, Music, BookOpen, Moon, Users, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { interleaveAds } from "@/components/InFeedAdBanner";

interface Video {
  id: string;
  title: string;
  thumbnail: string;
  duration: string;
  views: string;
  category: string;
  videoUrl: string;
  isNew: boolean;
  source: 'local' | 'youtube';
}

const YOUTUBE_TO_APP_CATEGORY: Record<string, string> = {
  'Movies': 'movies',
  'Music': 'music',
  'Songs & Nasheeds': 'music',
  'Community': 'community',
  'News & Community': 'community',
  'Religion': 'religion',
  'Quran in Soninke': 'religion',
  'Islamic Lessons': 'religion',
  'Culture': 'culture',
  'History & Culture': 'histories',
  'Histories': 'histories',
  'Language Learning': 'education',
  'Kids Content': 'kids',
};

const CATEGORIES = [
  { id: 'all', label: 'All', icon: Film },
  { id: 'movies', label: 'Movies', icon: Film },
  { id: 'music', label: 'Music', icon: Music },
  { id: 'religion', label: 'Religion', icon: Moon },
  { id: 'histories', label: 'Histories', icon: Globe },
  { id: 'culture', label: 'Culture', icon: Globe },
  { id: 'community', label: 'Community', icon: Users },
  { id: 'education', label: 'Education', icon: BookOpen },
];

const MoviesPage = () => {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('all');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchAll = async () => {
      const [localRes, ytRes] = await Promise.all([
        supabase.from('videos').select('*').eq('status', 'published').order('created_at', { ascending: false }),
        supabase.from('youtube_videos').select('*').eq('status', 'approved').order('published_at', { ascending: false }),
      ]);

      const all: Video[] = [];

      if (localRes.data) {
        all.push(...localRes.data.map(v => ({
          id: v.id,
          title: v.title,
          thumbnail: v.thumbnail_url || '',
          duration: v.duration || '',
          views: `${v.view_count || 0}`,
          category: v.category.toLowerCase(),
          videoUrl: v.video_url || '',
          isNew: new Date(v.created_at).getTime() > Date.now() - 7 * 24 * 60 * 60 * 1000,
          source: 'local' as const,
        })));
      }

      if (ytRes.data) {
        all.push(...ytRes.data.map((v: any) => ({
          id: `yt-${v.youtube_video_id}`,
          title: v.title,
          thumbnail: v.thumbnail_url || `https://img.youtube.com/vi/${v.youtube_video_id}/hqdefault.jpg`,
          duration: v.duration || '0:00',
          views: `${v.youtube_view_count || 0}`,
          category: YOUTUBE_TO_APP_CATEGORY[v.category] || v.category?.toLowerCase() || 'culture',
          videoUrl: `https://www.youtube.com/watch?v=${v.youtube_video_id}`,
          isNew: v.published_at ? new Date(v.published_at).getTime() > Date.now() - 7 * 24 * 60 * 60 * 1000 : false,
          source: 'youtube' as const,
        })));
      }

      setVideos(all);
      setLoading(false);
    };

    fetchAll();
  }, []);

  const filtered = activeCategory === 'all' ? videos : videos.filter(v => v.category === activeCategory);

  const handleClick = (video: Video) => {
    navigate(`/watch/${video.id}`);
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header />

      <main className="pt-20 px-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <Film className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Videos</h1>
              <p className="text-sm text-muted-foreground">
                {filtered.length} {filtered.length === 1 ? 'video' : 'videos'}
              </p>
            </div>
          </div>
          <Button variant="outline" size="icon" className="rounded-xl" onClick={() => navigate('/search')}>
            <Search className="w-4 h-4" />
          </Button>
        </div>

        {/* Category filter tabs */}
        <div className="flex gap-2 overflow-x-auto pb-3 mb-4 scrollbar-hide">
          {CATEGORIES.map(cat => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={cn(
                "flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all",
                activeCategory === cat.id
                  ? "bg-primary text-primary-foreground shadow-lg shadow-primary/30"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              )}
            >
              <cat.icon className="w-3.5 h-3.5" />
              {cat.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
              <Film className="w-10 h-10 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold text-foreground">No videos yet</h3>
            <p className="text-sm text-muted-foreground mt-1 max-w-xs">
              Videos will appear here when content is available
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {interleaveAds(filtered.map((video, index) => (
              <div
                key={video.id}
                className="animate-fade-up"
                style={{ animationDelay: `${index * 40}ms` }}
              >
                <VideoCard
                  video={{
                    id: video.id,
                    title: video.title,
                    thumbnail: video.thumbnail,
                    duration: video.duration,
                    views: video.views,
                    category: video.category,
                    videoUrl: video.videoUrl,
                    isNew: video.isNew,
                  }}
                  variant="youtube"
                  onClick={() => handleClick(video)}
                />
              </div>
            )), 4, 0, "movies")}
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
};

export default MoviesPage;
