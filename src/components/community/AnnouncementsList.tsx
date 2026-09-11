import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import AnnouncementCard from './AnnouncementCard';
import { Skeleton } from '@/components/ui/skeleton';

interface AnnouncementsListProps {
  locationId?: string;
  limit?: number;
}

const AnnouncementsList = ({ locationId, limit }: AnnouncementsListProps) => {
  const { data: announcements, isLoading } = useQuery({
    queryKey: ['announcements', locationId, limit],
    queryFn: async () => {
      let query = supabase
        .from('announcements')
        .select(`
          *,
          locations (country, city, diaspora_group)
        `)
        .eq('status', 'approved')
        .order('is_pinned', { ascending: false })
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
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-32 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  if (!announcements || announcements.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground text-lg">No announcements yet</p>
        <p className="text-sm text-muted-foreground mt-1">Check back later for community updates</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {announcements.map((announcement) => (
        <AnnouncementCard key={announcement.id} announcement={announcement} />
      ))}
    </div>
  );
};

export default AnnouncementsList;
