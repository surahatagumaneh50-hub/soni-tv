import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import NewsCard from './NewsCard';
import { Skeleton } from '@/components/ui/skeleton';

interface NewsListProps {
  locationId?: string;
  limit?: number;
}

const NewsList = ({ locationId, limit }: NewsListProps) => {
  const { data: news, isLoading } = useQuery({
    queryKey: ['news_posts', locationId, limit],
    queryFn: async () => {
      let query = supabase
        .from('news_posts')
        .select(`
          *,
          locations (country, city, diaspora_group)
        `)
        .eq('status', 'approved')
        .order('is_breaking', { ascending: false })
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
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-32 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  if (!news || news.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground text-lg">No news yet</p>
        <p className="text-sm text-muted-foreground mt-1">Stay tuned for community updates</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {news.map((post) => (
        <NewsCard key={post.id} news={post} />
      ))}
    </div>
  );
};

export default NewsList;
