import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Header } from '@/components/Header';
import { BottomNav } from '@/components/BottomNav';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { UserChannel } from '@/hooks/useCreator';
import { toast } from 'sonner';
import { Users, Tv, Play } from 'lucide-react';

interface ContentItem {
  id: string;
  title: string;
  thumbnail_url: string | null;
}

const ChannelPage = () => {
  const { handle } = useParams<{ handle: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [channel, setChannel] = useState<UserChannel | null>(null);
  const [videos, setVideos] = useState<ContentItem[]>([]);
  const [shorts, setShorts] = useState<ContentItem[]>([]);
  const [following, setFollowing] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!handle) return;
    setLoading(true);
    const { data: ch } = await supabase.from('user_channels').select('*').eq('handle', handle).maybeSingle();
    if (!ch) { setChannel(null); setLoading(false); return; }
    const channelData = ch as UserChannel;
    setChannel(channelData);

    const [{ data: v }, { data: s }, followRes] = await Promise.all([
      supabase.from('videos').select('id, title, thumbnail_url').eq('channel_id', channelData.id).order('created_at', { ascending: false }),
      supabase.from('shorts').select('id, title, thumbnail_url').eq('channel_id', channelData.id).order('created_at', { ascending: false }),
      user
        ? supabase.from('channel_followers').select('id').eq('channel_id', channelData.id).eq('user_id', user.id).maybeSingle()
        : Promise.resolve({ data: null } as { data: null }),
    ]);
    setVideos((v as ContentItem[]) || []);
    setShorts((s as ContentItem[]) || []);
    setFollowing(!!followRes?.data);
    setLoading(false);
  }, [handle, user]);

  useEffect(() => { load(); }, [load]);

  const toggleFollow = async () => {
    if (!user) { navigate(`/auth?next=/channel/${handle}`); return; }
    if (!channel) return;
    if (following) {
      const { error } = await supabase.from('channel_followers').delete().eq('channel_id', channel.id).eq('user_id', user.id);
      if (error) { toast.error('Could not unfollow'); return; }
      setFollowing(false);
      setChannel({ ...channel, follower_count: Math.max(channel.follower_count - 1, 0) });
    } else {
      const { error } = await supabase.from('channel_followers').insert([{ channel_id: channel.id, user_id: user.id }]);
      if (error) { toast.error('Could not follow'); return; }
      setFollowing(true);
      setChannel({ ...channel, follower_count: channel.follower_count + 1 });
      toast.success(`Following ${channel.name}`);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-primary">Loading...</div>
      </div>
    );
  }

  if (!channel) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <Header />
        <main className="pt-24 px-4 text-center space-y-3">
          <Tv className="w-10 h-10 mx-auto text-muted-foreground" />
          <h1 className="text-xl font-bold text-foreground">Channel not found</h1>
          <Button variant="outline" onClick={() => navigate('/')}>Back home</Button>
        </main>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header />
      <main className="pt-16 pb-6">
        <div className="h-32 sm:h-48 w-full bg-gradient-to-r from-primary/30 to-accent/30 overflow-hidden">
          {channel.banner_url && <img src={`${channel.banner_url}`} alt={`${channel.name} banner`} className="w-full h-full object-cover" />}
        </div>

        <div className="px-4 max-w-5xl mx-auto -mt-10 space-y-6">
          <div className="flex items-end gap-4">
            <div className="w-20 h-20 rounded-full bg-muted border-4 border-background overflow-hidden flex items-center justify-center">
              {channel.avatar_url
                ? <img src={channel.avatar_url} alt={`${channel.name} logo`} className="w-full h-full object-cover" />
                : <Tv className="w-8 h-8 text-muted-foreground" />}
            </div>
            <div className="flex-1 pb-1">
              <h1 className="text-xl font-bold text-foreground">{channel.name}</h1>
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <Users className="w-3.5 h-3.5" /> {channel.follower_count} follower{channel.follower_count === 1 ? '' : 's'} • @{channel.handle}
              </p>
            </div>
            {user?.id !== channel.owner_id && (
              <Button variant={following ? 'outline' : 'default'} onClick={toggleFollow}>
                {following ? 'Following' : 'Follow'}
              </Button>
            )}
          </div>

          {channel.description && <p className="text-sm text-muted-foreground">{channel.description}</p>}

          <Tabs defaultValue="videos">
            <TabsList>
              <TabsTrigger value="videos">Videos ({videos.length})</TabsTrigger>
              <TabsTrigger value="shorts">Shorts ({shorts.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="videos">
              {videos.length === 0 ? (
                <p className="text-muted-foreground text-sm py-6">No videos yet.</p>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                  {videos.map((v) => (
                    <Card key={v.id} variant="elevated" className="overflow-hidden cursor-pointer" onClick={() => navigate(`/watch/${v.id}`)}>
                      <div className="aspect-video bg-muted flex items-center justify-center">
                        {v.thumbnail_url ? <img src={v.thumbnail_url} alt={v.title} className="w-full h-full object-cover" loading="lazy" /> : <Play className="w-6 h-6 text-muted-foreground" />}
                      </div>
                      <p className="p-2 text-sm text-foreground line-clamp-2">{v.title}</p>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="shorts">
              {shorts.length === 0 ? (
                <p className="text-muted-foreground text-sm py-6">No shorts yet.</p>
              ) : (
                <div className="grid grid-cols-3 md:grid-cols-5 gap-3">
                  {shorts.map((s) => (
                    <Card key={s.id} variant="elevated" className="overflow-hidden cursor-pointer" onClick={() => navigate('/shorts')}>
                      <div className="aspect-[9/16] bg-muted flex items-center justify-center">
                        {s.thumbnail_url ? <img src={s.thumbnail_url} alt={s.title} className="w-full h-full object-cover" loading="lazy" /> : <Play className="w-5 h-5 text-muted-foreground" />}
                      </div>
                      <p className="p-2 text-xs text-foreground line-clamp-2">{s.title}</p>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </main>
      <BottomNav />
    </div>
  );
};

export default ChannelPage;
