import { useEffect, useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { 
  Users, Film, Eye, Clock, TrendingUp, 
  BarChart3, PieChart, ArrowUp, ArrowDown
} from 'lucide-react';

interface Stats {
  totalUsers: number;
  totalVideos: number;
  totalViews: number;
  totalWatchTime: number;
}

interface TopContent {
  title: string;
  views: number;
  category: string;
  type: string;
}

interface CategoryStat {
  name: string;
  percentage: number;
  count: number;
  color: string;
}

const Analytics = () => {
  const [stats, setStats] = useState<Stats>({
    totalUsers: 0,
    totalVideos: 0,
    totalViews: 0,
    totalWatchTime: 0,
  });
  const [topContent, setTopContent] = useState<TopContent[]>([]);
  const [categoryStats, setCategoryStats] = useState<CategoryStat[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    setLoading(true);
    
    try {
      // Fetch basic stats
      const [
        { count: userCount },
        { count: videoCount },
        { count: youtubeVideoCount },
        { count: shortsCount },
        { count: communityVideoCount }
      ] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('videos').select('*', { count: 'exact', head: true }),
        supabase.from('youtube_videos').select('*', { count: 'exact', head: true }).eq('status', 'approved'),
        supabase.from('shorts').select('*', { count: 'exact', head: true }),
        supabase.from('community_videos').select('*', { count: 'exact', head: true }).eq('status', 'approved')
      ]);

      // Get total views from all content types
      const [
        { data: videoViews },
        { data: youtubeViews },
        { data: shortsViews },
        { data: communityViews }
      ] = await Promise.all([
        supabase.from('videos').select('view_count'),
        supabase.from('youtube_videos').select('view_count').eq('status', 'approved'),
        supabase.from('shorts').select('view_count'),
        supabase.from('community_videos').select('view_count').eq('status', 'approved')
      ]);

      const totalViews = [
        ...(videoViews || []),
        ...(youtubeViews || []),
        ...(shortsViews || []),
        ...(communityViews || [])
      ].reduce((sum, item) => sum + (item.view_count || 0), 0);

      // Get watch time from watch_history
      const { data: watchData } = await supabase
        .from('watch_history')
        .select('watched_seconds');
      
      const totalWatchTime = (watchData || []).reduce((sum, item) => sum + (item.watched_seconds || 0), 0);

      setStats({
        totalUsers: userCount || 0,
        totalVideos: (videoCount || 0) + (youtubeVideoCount || 0) + (shortsCount || 0) + (communityVideoCount || 0),
        totalViews,
        totalWatchTime: Math.floor(totalWatchTime / 3600) // Convert to hours
      });

      // Fetch top content by views
      const [
        { data: topVideos },
        { data: topYoutubeVideos },
        { data: topShorts },
        { data: topCommunityVideos }
      ] = await Promise.all([
        supabase.from('videos').select('title, view_count, category').order('view_count', { ascending: false }).limit(10),
        supabase.from('youtube_videos').select('title, view_count, category').eq('status', 'approved').order('view_count', { ascending: false }).limit(10),
        supabase.from('shorts').select('title, view_count, category').order('view_count', { ascending: false }).limit(10),
        supabase.from('community_videos').select('title, view_count, category').eq('status', 'approved').order('view_count', { ascending: false }).limit(10)
      ]);

      const allContent: TopContent[] = [
        ...(topVideos || []).map(v => ({ ...v, type: 'video', views: v.view_count || 0 })),
        ...(topYoutubeVideos || []).map(v => ({ ...v, type: 'youtube', views: v.view_count || 0 })),
        ...(topShorts || []).map(v => ({ ...v, type: 'shorts', views: v.view_count || 0 })),
        ...(topCommunityVideos || []).map(v => ({ ...v, type: 'community', views: v.view_count || 0 }))
      ].sort((a, b) => b.views - a.views).slice(0, 5);

      setTopContent(allContent);

      // Calculate category distribution
      const categoryMap = new Map<string, number>();
      allContent.forEach(content => {
        const category = content.category || 'Other';
        categoryMap.set(category, (categoryMap.get(category) || 0) + content.views);
      });

      const totalCategoryViews = Array.from(categoryMap.values()).reduce((sum, views) => sum + views, 0);
      const categories: CategoryStat[] = Array.from(categoryMap.entries())
        .map(([name, count]) => ({
          name,
          count,
          percentage: totalCategoryViews > 0 ? Math.round((count / totalCategoryViews) * 100) : 0,
          color: getCategoryColor(name)
        }))
        .sort((a, b) => b.percentage - a.percentage)
        .slice(0, 5);

      setCategoryStats(categories);
      
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const getCategoryColor = (category: string) => {
    const colors = {
      'Movies': 'bg-primary',
      'Music': 'bg-accent',
      'Culture': 'bg-blue-500',
      'Education': 'bg-green-500',
      'Live TV': 'bg-amber-500',
      'Religion': 'bg-purple-500',
      'Shorts': 'bg-pink-500',
      'Community': 'bg-cyan-500',
      'Other': 'bg-gray-500'
    };
    return colors[category as keyof typeof colors] || 'bg-muted';
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  const statsCards = [
    { label: 'Total Users', value: formatNumber(stats.totalUsers), icon: Users, color: 'text-primary' },
    { label: 'Total Content', value: formatNumber(stats.totalVideos), icon: Film, color: 'text-accent' },
    { label: 'Total Views', value: formatNumber(stats.totalViews), icon: Eye, color: 'text-blue-500' },
    { label: 'Watch Time (hrs)', value: formatNumber(stats.totalWatchTime), icon: Clock, color: 'text-green-500' },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Analytics</h1>
          <p className="text-muted-foreground">Monitor app performance and engagement</p>
        </div>

        {/* Overview Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {statsCards.map((stat) => {
            const Icon = stat.icon;
            return (
              <Card key={stat.label} variant="elevated" className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                    <p className="text-2xl font-bold text-foreground mt-1">
                      {loading ? '...' : stat.value}
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Icon className={`w-5 h-5 ${stat.color}`} />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Top Content */}
          <Card variant="elevated" className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-foreground">Top Performing Content</h3>
              <BarChart3 className="w-5 h-5 text-muted-foreground" />
            </div>
            <div className="space-y-4">
              {loading ? (
                Array(5).fill(0).map((_, i) => (
                  <div key={i} className="flex items-center gap-4">
                    <div className="w-6 h-6 rounded-full bg-muted animate-pulse" />
                    <div className="flex-1 space-y-1">
                      <div className="h-4 bg-muted rounded animate-pulse" />
                      <div className="h-3 bg-muted rounded w-16 animate-pulse" />
                    </div>
                    <div className="w-16 h-4 bg-muted rounded animate-pulse" />
                  </div>
                ))
              ) : topContent.length > 0 ? (
                topContent.map((content, index) => (
                  <div key={index} className="flex items-center gap-4">
                    <span className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-sm font-medium text-primary">
                      {index + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground truncate">{content.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {content.category} • {content.type}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-foreground">{formatNumber(content.views)}</p>
                      <p className="text-xs text-muted-foreground">views</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-muted-foreground text-center py-8">No content data available</p>
              )}
            </div>
          </Card>

          {/* Category Distribution */}
          <Card variant="elevated" className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-foreground">Views by Category</h3>
              <PieChart className="w-5 h-5 text-muted-foreground" />
            </div>
            <div className="space-y-4">
              {loading ? (
                Array(5).fill(0).map((_, i) => (
                  <div key={i} className="space-y-2">
                    <div className="flex justify-between">
                      <div className="h-4 bg-muted rounded w-20 animate-pulse" />
                      <div className="h-4 bg-muted rounded w-8 animate-pulse" />
                    </div>
                    <div className="h-2 bg-muted rounded-full animate-pulse" />
                  </div>
                ))
              ) : categoryStats.length > 0 ? (
                categoryStats.map((category) => (
                  <div key={category.name}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-foreground">{category.name}</span>
                      <span className="text-sm text-muted-foreground">{category.percentage}%</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div 
                        className={`h-full ${category.color} rounded-full`}
                        style={{ width: `${category.percentage}%` }}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-muted-foreground text-center py-8">No category data available</p>
              )}
            </div>
          </Card>
        </div>

        {/* Chart Placeholder */}
        <Card variant="elevated" className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-foreground">Views Over Time</h3>
            <div className="flex gap-2">
              {['7D', '30D', '90D', '1Y'].map((period) => (
                <button
                  key={period}
                  className="px-3 py-1 text-sm rounded-lg hover:bg-muted transition-colors text-muted-foreground"
                >
                  {period}
                </button>
              ))}
            </div>
          </div>
          <div className="h-64 flex items-center justify-center border border-dashed border-border rounded-lg">
            <p className="text-muted-foreground">Chart visualization coming soon</p>
          </div>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default Analytics;
