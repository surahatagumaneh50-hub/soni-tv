import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { 
  Users, Film, Radio, Eye, TrendingUp, 
  PlayCircle, MessageSquare, CreditCard 
} from 'lucide-react';

interface Stats {
  totalUsers: number;
  totalVideos: number;
  liveStreams: number;
  pendingComments: number;
  activeSubscriptions: number;
}

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<Stats>({
    totalUsers: 0,
    totalVideos: 0,
    liveStreams: 0,
    pendingComments: 0,
    activeSubscriptions: 0,
  });
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [topVideos, setTopVideos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // Fetch video count
        const { count: videoCount } = await supabase
          .from('videos')
          .select('*', { count: 'exact', head: true });

        // Fetch live streams count
        const { count: liveCount } = await supabase
          .from('live_streams')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'live');

        // Fetch pending comments
        const { count: commentCount } = await supabase
          .from('comments')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'pending');

        // Fetch active subscriptions
        const { count: subCount } = await supabase
          .from('user_subscriptions')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'active');

        // Fetch profiles count (as proxy for users)
        const { count: userCount } = await supabase
          .from('profiles')
          .select('*', { count: 'exact', head: true });

        setStats({
          totalUsers: userCount || 0,
          totalVideos: videoCount || 0,
          liveStreams: liveCount || 0,
          pendingComments: commentCount || 0,
          activeSubscriptions: subCount || 0,
        });

        // Fetch recent activity
        const { data: activity } = await supabase
          .from('activity_logs')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(10);

        setRecentActivity(activity || []);

        // Fetch top performing videos
        const { data: topData } = await supabase
          .from('videos')
          .select('id, title, category, view_count, like_count, status')
          .order('view_count', { ascending: false })
          .limit(5);
        setTopVideos(topData || []);
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const statCards = [
    { icon: Users, label: 'Total Users', value: stats.totalUsers, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { icon: Film, label: 'Videos', value: stats.totalVideos, color: 'text-primary', bg: 'bg-primary/10' },
    { icon: Radio, label: 'Live Now', value: stats.liveStreams, color: 'text-destructive', bg: 'bg-destructive/10' },
    { icon: MessageSquare, label: 'Pending Comments', value: stats.pendingComments, color: 'text-amber-500', bg: 'bg-amber-500/10' },
    { icon: CreditCard, label: 'Active Subs', value: stats.activeSubscriptions, color: 'text-accent', bg: 'bg-accent/10' },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground">Welcome to SONI TV Admin Panel</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {statCards.map((stat) => {
            const Icon = stat.icon;
            return (
              <Card key={stat.label} variant="elevated" className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                    <p className="text-2xl font-bold text-foreground mt-1">
                      {loading ? '...' : stat.value.toLocaleString()}
                    </p>
                  </div>
                  <div className={`w-10 h-10 rounded-lg ${stat.bg} flex items-center justify-center`}>
                    <Icon className={`w-5 h-5 ${stat.color}`} />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card variant="elevated" className="p-6">
            <h3 className="font-semibold text-foreground mb-4">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => navigate('/admin/content')} className="p-4 rounded-xl bg-primary/10 hover:bg-primary/20 transition-colors text-left">
                <Film className="w-6 h-6 text-primary mb-2" />
                <p className="font-medium text-foreground">Upload Video</p>
                <p className="text-xs text-muted-foreground">Add new content</p>
              </button>
              <button onClick={() => navigate('/admin/live-tv')} className="p-4 rounded-xl bg-destructive/10 hover:bg-destructive/20 transition-colors text-left">
                <Radio className="w-6 h-6 text-destructive mb-2" />
                <p className="font-medium text-foreground">Start Livestream</p>
                <p className="text-xs text-muted-foreground">Go live now</p>
              </button>
              <button onClick={() => navigate('/admin/comments')} className="p-4 rounded-xl bg-accent/10 hover:bg-accent/20 transition-colors text-left">
                <MessageSquare className="w-6 h-6 text-accent mb-2" />
                <p className="font-medium text-foreground">Moderate</p>
                <p className="text-xs text-muted-foreground">Review comments</p>
              </button>
              <button onClick={() => navigate('/admin/analytics')} className="p-4 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 transition-colors text-left">
                <TrendingUp className="w-6 h-6 text-blue-500 mb-2" />
                <p className="font-medium text-foreground">View Analytics</p>
                <p className="text-xs text-muted-foreground">Check performance</p>
              </button>
            </div>
          </Card>

          <Card variant="elevated" className="p-6">
            <h3 className="font-semibold text-foreground mb-4">Recent Activity</h3>
            {loading ? (
              <p className="text-muted-foreground text-sm">Loading...</p>
            ) : recentActivity.length > 0 ? (
              <div className="space-y-3">
                {recentActivity.slice(0, 5).map((activity) => (
                  <div key={activity.id} className="flex items-center gap-3 text-sm">
                    <div className="w-2 h-2 rounded-full bg-primary" />
                    <span className="text-foreground">{activity.action}</span>
                    <span className="text-muted-foreground ml-auto">
                      {new Date(activity.created_at).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">No recent activity</p>
            )}
          </Card>
        </div>

        {/* Top Content */}
        <Card variant="elevated" className="p-6">
          <h3 className="font-semibold text-foreground mb-4">Top Performing Content</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-sm text-muted-foreground border-b border-border">
                  <th className="pb-3 font-medium">Video</th>
                  <th className="pb-3 font-medium">Category</th>
                  <th className="pb-3 font-medium">Views</th>
                  <th className="pb-3 font-medium">Likes</th>
                  <th className="pb-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {loading ? (
                  <tr className="text-muted-foreground"><td colSpan={5} className="py-8 text-center">Loading...</td></tr>
                ) : topVideos.length > 0 ? (
                  topVideos.map((v) => (
                    <tr key={v.id} className="border-b border-border last:border-0">
                      <td className="py-3 pr-4 text-foreground font-medium truncate max-w-xs">{v.title}</td>
                      <td className="py-3 pr-4 text-muted-foreground">{v.category || '-'}</td>
                      <td className="py-3 pr-4 text-foreground">{(v.view_count || 0).toLocaleString()}</td>
                      <td className="py-3 pr-4 text-foreground">{(v.like_count || 0).toLocaleString()}</td>
                      <td className="py-3">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          v.status === 'published' ? 'bg-green-500/20 text-green-500' : 'bg-muted text-muted-foreground'
                        }`}>{v.status || 'draft'}</span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr className="text-muted-foreground">
                    <td colSpan={5} className="py-8 text-center">
                      No videos uploaded yet. Start by uploading your first video!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default AdminDashboard;
