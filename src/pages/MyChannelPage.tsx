import { useCallback, useEffect, useState } from 'react';
import { Header } from '@/components/Header';
import { BottomNav } from '@/components/BottomNav';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/hooks/useAuth';
import { useCreator } from '@/hooks/useCreator';
import { supabase } from '@/integrations/supabase/client';
import { UploadStudio } from '@/components/channel/UploadStudio';

import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Trash2, Users, Tv, Clapperboard, Lock } from 'lucide-react';

interface ContentItem {
  id: string;
  title: string;
  thumbnail_url: string | null;
}

const MyChannelPage = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { isCreator, channel, loading, refresh } = useCreator();

  const [form, setForm] = useState({ name: '', handle: '', description: '', avatar_url: '', banner_url: '' });
  const [saving, setSaving] = useState(false);

  const [videos, setVideos] = useState<ContentItem[]>([]);
  const [shorts, setShorts] = useState<ContentItem[]>([]);

  useEffect(() => {
    if (channel) {
      setForm({
        name: channel.name,
        handle: channel.handle,
        description: channel.description || '',
        avatar_url: channel.avatar_url || '',
        banner_url: channel.banner_url || '',
      });
    }
  }, [channel]);

  const fetchContent = useCallback(async () => {
    if (!channel) return;
    const [{ data: v }, { data: s }] = await Promise.all([
      supabase.from('videos').select('id, title, thumbnail_url').eq('channel_id', channel.id).order('created_at', { ascending: false }),
      supabase.from('shorts').select('id, title, thumbnail_url').eq('channel_id', channel.id).order('created_at', { ascending: false }),
    ]);
    setVideos((v as ContentItem[]) || []);
    setShorts((s as ContentItem[]) || []);
  }, [channel]);

  useEffect(() => { fetchContent(); }, [fetchContent]);

  const saveChannel = async () => {
    if (!user) return;
    const handle = form.handle.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
    if (!form.name.trim() || !handle) {
      toast.error('Channel name and handle are required');
      return;
    }
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      handle,
      description: form.description || null,
      avatar_url: form.avatar_url || null,
      banner_url: form.banner_url || null,
    };
    const { error } = channel
      ? await supabase.from('user_channels').update(payload).eq('id', channel.id)
      : await supabase.from('user_channels').insert([{ ...payload, owner_id: user.id }]);
    setSaving(false);
    if (error) {
      toast.error(error.message.includes('duplicate') ? 'That handle is already taken' : 'Could not save channel');
      return;
    }
    toast.success(channel ? 'Channel updated' : 'Channel created');
    refresh();
  };


  const removeItem = async (table: 'videos' | 'shorts', id: string) => {
    const { error } = await supabase.from(table).delete().eq('id', id);
    if (error) { toast.error('Could not delete'); return; }
    toast.success('Deleted');
    fetchContent();
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-primary">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <Header />
        <main className="pt-24 px-4 max-w-md mx-auto text-center space-y-4">
          <Lock className="w-10 h-10 mx-auto text-muted-foreground" />
          <h1 className="text-xl font-bold text-foreground">Sign in to manage your channel</h1>
          <Button onClick={() => navigate('/auth?next=/my-channel')}>Sign In</Button>
        </main>
        <BottomNav />
      </div>
    );
  }

  if (!isCreator) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <Header />
        <main className="pt-24 px-4 max-w-lg mx-auto text-center space-y-4">
          <Tv className="w-10 h-10 mx-auto text-muted-foreground" />
          <h1 className="text-xl font-bold text-foreground">Channel access required</h1>
          <p className="text-muted-foreground">
            Only users approved by a Super Admin can create a channel on SONI TV. Contact the SONI TV team to request creator access.
          </p>
        </main>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header />
      <main className="pt-20 px-4 max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-foreground">My Channel</h1>
            <p className="text-muted-foreground text-sm">
              {channel ? `${channel.follower_count} follower${channel.follower_count === 1 ? '' : 's'}` : 'Set up your channel to start publishing'}
            </p>
          </div>
          {channel && (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => navigate('/my-channel/uploads')}>
                <Clapperboard className="w-4 h-4 mr-2" /> Uploads
              </Button>
              <Button variant="outline" size="sm" onClick={() => navigate(`/channel/${channel.handle}`)}>
                <Users className="w-4 h-4 mr-2" /> View public page
              </Button>
            </div>
          )}
        </div>


        <Card variant="elevated" className="p-4 space-y-3">
          <h2 className="font-semibold text-foreground">{channel ? 'Channel details' : 'Create your channel'}</h2>
          <Input placeholder="Channel name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input placeholder="Handle (e.g. soninke-voices)" value={form.handle} onChange={(e) => setForm({ ...form, handle: e.target.value })} />
          <Textarea placeholder="Describe your channel" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <Input placeholder="Logo image URL" value={form.avatar_url} onChange={(e) => setForm({ ...form, avatar_url: e.target.value })} />
          <Input placeholder="Banner image URL" value={form.banner_url} onChange={(e) => setForm({ ...form, banner_url: e.target.value })} />
          <Button onClick={saveChannel} disabled={saving}>{channel ? 'Save changes' : 'Create channel'}</Button>
        </Card>

        {channel && (
          <Tabs defaultValue="videos">
            <TabsList>
              <TabsTrigger value="videos"><Tv className="w-4 h-4 mr-2" />Videos</TabsTrigger>
              <TabsTrigger value="shorts"><Clapperboard className="w-4 h-4 mr-2" />Shorts</TabsTrigger>
            </TabsList>

            <TabsContent value="videos" className="space-y-4">
              <UploadStudio kind="video" channelId={channel.id} channelName={channel.name} userId={user.id} onPublished={fetchContent} />
              {videos.map((item) => (
                <Card key={item.id} variant="elevated" className="p-3 flex items-center gap-3">
                  {item.thumbnail_url && <img src={item.thumbnail_url} alt={item.title} className="w-20 h-12 rounded object-cover" />}
                  <span className="flex-1 text-foreground text-sm">{item.title}</span>
                  <Button size="sm" variant="ghost" className="text-destructive" onClick={() => removeItem('videos', item.id)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </Card>
              ))}
            </TabsContent>

            <TabsContent value="shorts" className="space-y-4">
              <UploadStudio kind="short" channelId={channel.id} channelName={channel.name} userId={user.id} onPublished={fetchContent} />
              {shorts.map((item) => (
                <Card key={item.id} variant="elevated" className="p-3 flex items-center gap-3">
                  {item.thumbnail_url && <img src={item.thumbnail_url} alt={item.title} className="w-12 h-16 rounded object-cover" />}
                  <span className="flex-1 text-foreground text-sm">{item.title}</span>
                  <Button size="sm" variant="ghost" className="text-destructive" onClick={() => removeItem('shorts', item.id)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </Card>
              ))}
            </TabsContent>

          </Tabs>
        )}
      </main>
      <BottomNav />
    </div>
  );
};

export default MyChannelPage;
