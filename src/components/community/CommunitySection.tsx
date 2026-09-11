import { useNavigate } from 'react-router-dom';
import { ChevronRight, Calendar, Newspaper, Megaphone } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';

const CommunitySection = () => {
  const navigate = useNavigate();

  const { data: latestAnnouncement, isLoading: loadingAnnouncement } = useQuery({
    queryKey: ['latest_announcement'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('announcements')
        .select(`*, locations (country, city)`)
        .eq('status', 'approved')
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(1)
        .single();
      if (error && error.code !== 'PGRST116') throw error;
      return data;
    }
  });

  const { data: breakingNews, isLoading: loadingNews } = useQuery({
    queryKey: ['breaking_news'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('news_posts')
        .select('*')
        .eq('status', 'approved')
        .eq('is_breaking', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();
      if (error && error.code !== 'PGRST116') throw error;
      return data;
    }
  });

  const { data: featuredVideo, isLoading: loadingVideo } = useQuery({
    queryKey: ['featured_community_video'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('community_videos')
        .select('*')
        .eq('status', 'approved')
        .eq('is_featured', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();
      if (error && error.code !== 'PGRST116') throw error;
      return data;
    }
  });

  const isLoading = loadingAnnouncement || loadingNews || loadingVideo;

  return (
    <section className="py-6">
      <div className="flex items-center justify-between mb-4 px-4">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-primary" />
          <h2 className="text-xl font-bold">Community & News</h2>
        </div>
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => navigate('/community')}
          className="text-primary"
        >
          See all <ChevronRight className="w-4 h-4 ml-1" />
        </Button>
      </div>

      {isLoading ? (
        <div className="px-4 space-y-4">
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
        </div>
      ) : (
        <div className="px-4 space-y-4">
          {/* Breaking News Banner */}
          {breakingNews && (
            <Card 
              className="border-red-500 border-2 cursor-pointer hover:bg-accent transition-colors"
              onClick={() => navigate('/community')}
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Badge className="bg-red-500 animate-pulse shrink-0">
                    🔴 BREAKING
                  </Badge>
                  <div>
                    <h3 className="font-bold line-clamp-2">{breakingNews.title}</h3>
                    <p className="text-sm text-muted-foreground line-clamp-1 mt-1">
                      {breakingNews.summary || breakingNews.content}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Latest Announcement */}
          {latestAnnouncement && (
            <Card 
              className="cursor-pointer hover:bg-accent transition-colors"
              onClick={() => navigate('/community')}
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <Megaphone className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline" className="text-xs">
                        Announcement
                      </Badge>
                      {latestAnnouncement.event_date && (
                        <span className="text-xs text-muted-foreground">
                          {format(new Date(latestAnnouncement.event_date), 'MMM d')}
                        </span>
                      )}
                    </div>
                    <h3 className="font-semibold line-clamp-1">{latestAnnouncement.title}</h3>
                    <p className="text-sm text-muted-foreground line-clamp-1">
                      {latestAnnouncement.description}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Featured Community Video */}
          {featuredVideo && (
            <Card 
              className="cursor-pointer hover:ring-2 hover:ring-primary transition-all overflow-hidden"
              onClick={() => navigate(`/watch/${featuredVideo.id}?type=community`)}
            >
              <div className="flex">
                {featuredVideo.thumbnail_url && (
                  <div className="w-32 h-24 shrink-0">
                    <img 
                      src={featuredVideo.thumbnail_url} 
                      alt={featuredVideo.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <CardContent className="p-3 flex-1">
                  <Badge variant="secondary" className="text-xs mb-1">
                    🎥 Community Video
                  </Badge>
                  <h3 className="font-semibold line-clamp-2 text-sm">{featuredVideo.title}</h3>
                </CardContent>
              </div>
            </Card>
          )}

          {/* Empty state */}
          {!breakingNews && !latestAnnouncement && !featuredVideo && (
            <Card 
              className="cursor-pointer hover:bg-accent transition-colors"
              onClick={() => navigate('/community')}
            >
              <CardContent className="p-6 text-center">
                <Newspaper className="w-10 h-10 mx-auto mb-3 text-muted-foreground" />
                <p className="text-muted-foreground">No community updates yet</p>
                <p className="text-sm text-muted-foreground">Check back later for announcements and news</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </section>
  );
};

export default CommunitySection;
