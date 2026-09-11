import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import CommunityVideoCard from './CommunityVideoCard';
import { Skeleton } from '@/components/ui/skeleton';

interface CommunityVideosListProps {
  locationId?: string;
  limit?: number;
}

const CommunityVideosList = ({ locationId, limit }: CommunityVideosListProps) => {
  const { data: videos, isLoading } = useQuery({
    queryKey: ['community_videos', locationId, limit],
    queryFn: async () => {
      let query = supabase
        .from('community_videos')
        .select(`
          *,
          locations (country, city, diaspora_group)
        `)
        .eq('status', 'approved')
        .order('is_featured', { ascending: false })
        .order('created_at', { ascending: false });

      if (locationId) {
        query = query.eq('location_id', locationId);
      }

      if (limit) {
        query = query.limit(limit);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    }
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-40 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  if (!videos || videos.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground text-lg">No community videos yet</p>
        <p className="text-sm text-muted-foreground mt-1">Videos will appear here once published</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4">
      {videos.map((video) => (
        <CommunityVideoCard key={video.id} video={video} />
      ))}
    </div>
  );
};

export default CommunityVideosList;
