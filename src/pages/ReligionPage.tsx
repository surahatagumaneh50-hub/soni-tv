import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { VideoCard } from "@/components/VideoCard";
import IslamicCalendar from "@/components/religion/IslamicCalendar";
import ReligionHeroBanner from "@/components/religion/ReligionHeroBanner";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookOpen, Headphones, GraduationCap, Play, Calendar } from "lucide-react";
import { InFeedAdBanner } from "@/components/InFeedAdBanner";

interface VideoItem {
  id: string;
  title: string;
  thumbnail: string;
  duration: string;
  views: string;
  category: string;
  subCategory?: string;
  isLive?: boolean;
  isNew?: boolean;
  isPremium?: boolean;
  videoUrl?: string;
}

const subCategories = [
  { value: 'quran', label: 'Quran', icon: BookOpen },
  { value: 'audio', label: 'Audio', icon: Headphones },
  { value: 'lessons', label: 'Lessons', icon: GraduationCap },
  { value: 'lectures', label: 'Lectures', icon: Play },
];

const ReligionPage = () => {
  const navigate = useNavigate();
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    fetchReligiousContent();
  }, [activeTab]);

  const fetchReligiousContent = async () => {
    try {
      setLoading(true);
      let query = supabase
        .from('videos')
        .select('*')
        .eq('status', 'published')
        .eq('category', 'religion')
        .order('created_at', { ascending: false });

      if (activeTab !== 'all' && activeTab !== 'calendar') {
        query = query.eq('sub_category', activeTab);
      }

      const { data, error } = await query;

      if (!error && data) {
        const formattedVideos: VideoItem[] = data.map(video => ({
          id: video.id,
          title: video.title,
          thumbnail: video.thumbnail_url || 'https://images.unsplash.com/photo-1585036156171-384164a8c675?w=400',
          duration: video.duration || '0:00',
          views: `${video.view_count || 0} views`,
          category: video.category,
          subCategory: video.sub_category,
          isLive: video.is_live,
          isNew: video.published_at ? new Date(video.published_at) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) : false,
          videoUrl: video.video_url,
        }));
        setVideos(formattedVideos);
      }
    } catch (error) {
      console.error('Error fetching religious content:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleVideoClick = (video: VideoItem) => {
    navigate(`/watch/${video.id}`);
  };

  const getSubCategoryIcon = (subCategory?: string) => {
    const cat = subCategories.find(c => c.value === subCategory);
    return cat?.icon || BookOpen;
  };

  const renderContent = () => {
    if (activeTab === 'calendar') {
      return <IslamicCalendar />;
    }

    if (loading) {
      return (
        <div className="grid grid-cols-2 gap-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="aspect-video bg-muted animate-pulse rounded-lg" />
          ))}
        </div>
      );
    }

    if (videos.length === 0) {
      const tabLabel = activeTab === 'all' ? 'religious' : subCategories.find(c => c.value === activeTab)?.label?.toLowerCase() || '';
      return (
        <div className="text-center py-12 text-muted-foreground">
          <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>No {tabLabel} content available yet</p>
          <p className="text-sm mt-1">Check back soon for new content</p>
        </div>
      );
    }

    const items: React.ReactNode[] = [];
    let adCount = 0;

    videos.forEach((video, i) => {
      const SubCatIcon = getSubCategoryIcon(video.subCategory);
      items.push(
        <div key={video.id} className="relative">
          {video.subCategory && (
            <div className="absolute top-2 left-2 z-10 px-2 py-0.5 bg-emerald-600 text-white text-xs font-medium rounded flex items-center gap-1">
              <SubCatIcon className="w-3 h-3" />
              <span className="capitalize">{video.subCategory}</span>
            </div>
          )}
          <VideoCard
            video={video}
            onClick={() => handleVideoClick(video)}
          />
        </div>
      );

      // Insert ad after every 4 items
      if ((i + 1) % 4 === 0 && i < videos.length - 1) {
        items.push(
          <div key={`ad-${adCount}`} className="col-span-2">
            <InFeedAdBanner index={adCount} screen="religion" />
          </div>
        );
        adCount++;
      }
    });

    return (
      <div className="grid grid-cols-2 gap-3">
        {items}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <Header />
      
      <main className="pt-16 px-4">
        <ReligionHeroBanner />

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-6 mb-6">
            <TabsTrigger value="all" className="text-xs">All</TabsTrigger>
            {subCategories.map((cat) => (
              <TabsTrigger key={cat.value} value={cat.value} className="flex items-center gap-1">
                <cat.icon className="w-4 h-4" />
                <span className="hidden sm:inline text-xs">{cat.label}</span>
              </TabsTrigger>
            ))}
            <TabsTrigger value="calendar" className="flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              <span className="hidden sm:inline text-xs">Calendar</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab}>
            {renderContent()}
          </TabsContent>
        </Tabs>
      </main>

      <BottomNav />
    </div>
  );
};

export default ReligionPage;
