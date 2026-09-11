import { useState, useEffect } from "react";
import { Header } from "@/components/Header";
import { CategoryNav } from "@/components/CategoryNav";
import { ContentRow } from "@/components/ContentRow";
import { LiveIndicator } from "@/components/LiveIndicator";
import { BottomNav } from "@/components/BottomNav";
import { SoniTVBanner } from "@/components/SoniTVBanner";
import { VideoCard } from "@/components/VideoCard";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Sparkles, TrendingUp, Film, Music, Globe, BookOpen, Users, Moon, Heart, Play, Search, Tv } from "lucide-react";
import { Button } from "@/components/ui/button";
import heroBanner from "@/assets/hero-banner.jpg";
import { InFeedAdBanner, interleaveAds } from "@/components/InFeedAdBanner";
import { Footer } from "@/components/Footer";
import { WebsitesRow } from "@/components/WebsitesRow";

interface VideoItem {
  id: string;
  title: string;
  thumbnail: string;
  duration: string;
  views: string;
  category: string;
  isLive?: boolean;
  isNew?: boolean;
  isPremium?: boolean;
  videoUrl?: string;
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

const Index = () => {
  const [activeCategory, setActiveCategory] = useState("all");
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [liveStreams, setLiveStreams] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    fetchContent();
  }, []);

  const fetchContent = async () => {
    setLoading(true);
    
    const [videosRes, ytRes, streamsRes] = await Promise.all([
      supabase.from('videos').select('*').eq('status', 'published').order('created_at', { ascending: false }),
      supabase.from('youtube_videos').select('*').eq('status', 'approved').order('published_at', { ascending: false }),
      supabase.from('live_streams').select('*').order('created_at', { ascending: false }),
    ]);

    const allVideos: VideoItem[] = [];

    if (videosRes.data) {
      allVideos.push(...videosRes.data.map(v => ({
        id: v.id,
        title: v.title,
        thumbnail: v.thumbnail_url || '',
        duration: v.duration || '0m',
        views: `${v.view_count || 0}`,
        category: v.category,
        isLive: v.is_live,
        isNew: new Date(v.created_at).getTime() > Date.now() - 7 * 24 * 60 * 60 * 1000,
        isPremium: false,
        videoUrl: v.video_url || '',
      })));
    }

    if (ytRes.data) {
      allVideos.push(...ytRes.data.map((v: any) => {
        const appCategory = YOUTUBE_TO_APP_CATEGORY[v.category] || v.category?.toLowerCase() || 'culture';
        return {
          id: `yt-${v.youtube_video_id}`,
          title: v.title,
          thumbnail: v.thumbnail_url || `https://img.youtube.com/vi/${v.youtube_video_id}/hqdefault.jpg`,
          duration: v.duration || '0:00',
          views: `${v.youtube_view_count || 0}`,
          category: appCategory,
          isLive: false,
          isNew: v.published_at ? new Date(v.published_at).getTime() > Date.now() - 7 * 24 * 60 * 60 * 1000 : false,
          isPremium: false,
          videoUrl: `https://www.youtube.com/watch?v=${v.youtube_video_id}`,
        };
      }));
    }

    setVideos(allVideos);

    if (streamsRes.data) {
      setLiveStreams(streamsRes.data.map(s => ({
        id: s.id,
        title: s.title,
        thumbnail: s.thumbnail_url || '',
        duration: s.status === 'live' ? 'LIVE' : 'OFFLINE',
        views: `${s.viewer_count || 0} watching`,
        category: s.category || 'live',
        isLive: s.status === 'live',
        videoUrl: s.stream_url || '',
      })));
    }

    setLoading(false);
  };

  const getFilteredVideos = () => {
    if (activeCategory === 'all') return videos;
    if (activeCategory === 'live') return liveStreams;
    return videos.filter(v => v.category.toLowerCase() === activeCategory.toLowerCase());
  };

  const filteredVideos = getFilteredVideos();
  const musicVideos = videos.filter(v => v.category.toLowerCase() === 'music');
  const movieVideos = videos.filter(v => v.category.toLowerCase() === 'movies');
  const cultureVideos = videos.filter(v => v.category.toLowerCase() === 'culture');
  const religionVideos = videos.filter(v => v.category.toLowerCase() === 'religion');
  const communityVideos = videos.filter(v => v.category.toLowerCase() === 'community');
  const educationVideos = videos.filter(v => v.category.toLowerCase() === 'education');
  const kidsVideos = videos.filter(v => v.category.toLowerCase() === 'kids');
  const historiesVideos = videos.filter(v => v.category.toLowerCase() === 'histories');
  const parseViews = (v: string) => parseInt(String(v).replace(/\D/g, ''), 10) || 0;
  const newVideos = videos.filter(v => v.isNew);
  const topByViews = [...videos].sort((a, b) => parseViews(b.views) - parseViews(a.views));
  const featuredMap = new Map<string, VideoItem>();
  [...newVideos, ...movieVideos, ...musicVideos, ...topByViews].forEach(v => {
    if (!featuredMap.has(v.id)) featuredMap.set(v.id, v);
  });
  const featuredVideos = Array.from(featuredMap.values()).slice(0, 12);

  const hasContent = videos.length > 0 || liveStreams.length > 0;

  const handleVideoClick = (video: VideoItem) => {
    if (video.isLive || video.category === 'live') {
      navigate(`/live/${video.id}`);
    } else if (video.id.startsWith('yt-')) {
      const ytId = video.id.replace('yt-', '');
      navigate(`/watch/yt-${ytId}`);
    } else {
      navigate(`/watch/${video.id}`);
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'live': return <Sparkles className="w-5 h-5" />;
      case 'music': return <Music className="w-5 h-5" />;
      case 'movies': return <Film className="w-5 h-5" />;
      case 'culture': return <Globe className="w-5 h-5" />;
      case 'religion': return <Moon className="w-5 h-5" />;
      case 'community': return <Users className="w-5 h-5" />;
      case 'education': return <BookOpen className="w-5 h-5" />;
      case 'histories': return <Globe className="w-5 h-5" />;
      default: return <TrendingUp className="w-5 h-5" />;
    }
  };

  const getCategoryTitle = (category: string) => {
    switch (category) {
      case 'live': return 'Live Channels';
      case 'music': return 'Music Videos';
      case 'movies': return 'Movies & Series';
      case 'culture': return 'Culture & Heritage';
      case 'religion': return 'Religion & Islamic';
      case 'community': return 'Community';
      case 'education': return 'Education';
      case 'kids': return 'Kids Content';
      case 'histories': return 'Histories';
      default: return category.charAt(0).toUpperCase() + category.slice(1);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header />
      
      <main className="pt-16">
        {/* Modern Hero Section */}
        <section className="relative h-[50vh] min-h-[320px] max-h-[420px] overflow-hidden">
          <div className="absolute inset-0">
            <img src={heroBanner} alt="Soninke TV" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-background/20" />
          </div>
          <div className="absolute inset-0 flex flex-col justify-end p-5 pb-6">
            <div className="animate-fade-up space-y-3">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 bg-primary/90 text-primary-foreground text-xs font-bold rounded-full">
                  SONI TV
                </span>
                <span className="px-2.5 py-1 bg-accent/20 text-accent text-xs font-bold rounded-full">
                  🌍 Soninke Worldwide
                </span>
              </div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-foreground leading-tight">
                Your Culture,{" "}
                <span className="text-gradient">Your Stories</span>
              </h1>
              <p className="text-sm text-muted-foreground max-w-sm">
                Stream movies, music, religion & community content in Soninke
              </p>
              <div className="flex items-center gap-3 pt-1">
                <Button
                  variant="hero"
                  size="lg"
                  className="gap-2 rounded-xl"
                  onClick={() => navigate("/search")}
                >
                  <Search className="w-4 h-4" />
                  Explore
                </Button>
                <Button
                  variant="glass"
                  size="lg"
                  className="gap-2 rounded-xl"
                  onClick={() => navigate("/donate")}
                >
                  <Heart className="w-4 h-4" />
                  Donate
                </Button>
                <Button
                  variant="glass"
                  size="lg"
                  className="gap-2 rounded-xl hidden md:inline-flex"
                  onClick={() => navigate("/tv")}
                >
                  <Tv className="w-4 h-4" />
                  TV Mode
                </Button>
              </div>
            </div>
          </div>
        </section>

        <CategoryNav 
          activeCategory={activeCategory} 
          onCategoryChange={setActiveCategory} 
        />

        <WebsitesRow />

        <LiveIndicator />

        {activeCategory === 'all' && <SoniTVBanner />}

        <div className="mt-4 space-y-2">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : !hasContent ? (
            <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
              <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
                <Film className="w-10 h-10 text-muted-foreground" />
              </div>
              <p className="text-muted-foreground text-lg font-medium">No content available yet</p>
              <p className="text-muted-foreground text-sm mt-2">
                Content will appear here once added by admin
              </p>
            </div>
          ) : activeCategory === 'all' ? (
          <>
              {featuredVideos.length > 0 && (
                <ContentRow title="🔥 Trending Now" subtitle="Most watched this week" videos={featuredVideos} variant="large" />
              )}
              {liveStreams.length > 0 && (
                <ContentRow title="📺 Live Channels" subtitle="Watch live content" videos={liveStreams} />
              )}
              <div className="px-4"><InFeedAdBanner index={0} screen="home" /></div>
              {religionVideos.length > 0 && (
                <ContentRow title="🕌 Religion & Islamic" subtitle="Quran, lessons & nasheeds" videos={religionVideos} />
              )}
              {movieVideos.length > 0 && (
                <ContentRow title="🎬 Movies & Series" subtitle="Full-length films" videos={movieVideos} />
              )}
              <div className="px-4"><InFeedAdBanner index={1} screen="home" /></div>
              {musicVideos.length > 0 && (
                <ContentRow title="🎵 Music Videos" subtitle="Traditional and modern artists" videos={musicVideos} />
              )}
              {communityVideos.length > 0 && (
                <ContentRow title="🤝 Community" subtitle="News & community content" videos={communityVideos} />
              )}
              <div className="px-4"><InFeedAdBanner index={2} screen="home" /></div>
              {cultureVideos.length > 0 && (
                <ContentRow title="🏺 Culture & Heritage" subtitle="Learn about traditions" videos={cultureVideos} />
              )}
              {educationVideos.length > 0 && (
                <ContentRow title="📚 Education" subtitle="Language & learning" videos={educationVideos} />
              )}
              {historiesVideos.length > 0 && (
                <ContentRow title="📜 Histories" subtitle="Historical content & documentaries" videos={historiesVideos} />
              )}
              {kidsVideos.length > 0 && (
                <ContentRow title="👶 Kids Content" subtitle="Fun for little ones" videos={kidsVideos} />
              )}
            </>
          ) : (
            <div className="px-4">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center text-primary-foreground">
                  {getCategoryIcon(activeCategory)}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-foreground">
                    {getCategoryTitle(activeCategory)}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {filteredVideos.length} {filteredVideos.length === 1 ? 'video' : 'videos'}
                  </p>
                </div>
              </div>
              
              {filteredVideos.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                    {getCategoryIcon(activeCategory)}
                  </div>
                  <p className="text-muted-foreground font-medium">No {activeCategory} content yet</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
                  {interleaveAds(filteredVideos.map((video, index) => (
                    <div 
                      key={video.id}
                      className="animate-fade-up"
                      style={{ animationDelay: `${index * 50}ms` }}
                    >
                      <VideoCard
                        video={video}
                        variant="youtube"
                        onClick={() => handleVideoClick(video)}
                      />
                    </div>
                  )), 4, 0, "home")}
                </div>
              )}
            </div>
          )}
        </div>

        <Footer />
      </main>

      <BottomNav />
    </div>
  );
};

export default Index;
