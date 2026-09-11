import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '@/components/Header';
import { BottomNav } from '@/components/BottomNav';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/hooks/useAuth';
import { useCreator } from '@/hooks/useCreator';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Eye, Heart, Play, Trash2, Upload, Tv, Lock, EyeOff, Clock } from 'lucide-react';

interface UploadItem {
  id: string;
  title: string;
  thumbnail_url: string | null;
  video_url: string | null;
  view_count: number | null;
  like_count: number | null;
  created_at: string;
  status?: string | null;
  is_visible?: boolean | null;
  tags?: string[] | null;
}

type Kind = 'videos' | 'shorts';

const MyChannelUploadsPage = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { isCreator, channel, loading } = useCreator();

  const [videos, setVideos] = useState<UploadItem[]>([]);
  const [shorts, setShorts] = useState<UploadItem[]>([]);
  const [q, setQ] = useState('');

  const fetchAll = useCallback(async () => {
    if (!channel) return;
    const [{ data: v }, { data: s }] = await Promise.all([
      supabase.from('videos')
        .select('id, title, thumbnail_url, video_url, view_count, like_count, created_at, status, tags')
        .eq('channel_id', channel.id).order('created_at', { ascending: false }),
      supabase.from('shorts')
        .select('id, title, thumbnail_url, video_url, view_count, like_count, created_at, is_visible, tags')
        .eq('channel_id', channel.id).order('created_at', { ascending: false }),
    ]);
    setVideos((v as UploadItem[]) || []);
    setShorts((s as UploadItem[]) || []);
  }, [channel]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const isProcessing = (item: UploadItem) => !item.video_url;
  const isPublished = (kind: Kind, item: UploadItem) =>
    kind === 'videos' ? item.status === 'published' : item.is_visible !== false;

  const togglePublish = async (kind: Kind, item: UploadItem) => {
    if (isProcessing(item)) { toast.error('Still processing — no media file yet'); return; }
    const next = !isPublished(kind, item);
    const { error } = kind === 'videos'
      ? await supabase.from('videos').update({ status: next ? 'published' : 'draft' }).eq('id', item.id)
      : await supabase.from('shorts').update({ is_visible: next }).eq('id', item.id);
    if (error) { toast.error('Could not update'); return; }
    toast.success(next ? 'Published' : 'Unpublished');
    fetchAll();
  };

  const remove = async (kind: Kind, id: string) => {
    const { error } = await supabase.from(kind).delete().eq('id', id);
    if (error) { toast.error('Could not delete'); return; }
    toast.success('Deleted');
    fetchAll();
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
          <h1 className="text-xl font-bold text-foreground">Sign in to see your uploads</h1>
          <Button onClick={() => navigate('/auth?next=/my-channel/uploads')}>Sign In</Button>
        </main>
        <BottomNav />
      </div>
    );
  }

  if (!isCreator || !channel) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <Header />
        <main className="pt-24 px-4 max-w-lg mx-auto text-center space-y-4">
          <Tv className="w-10 h-10 mx-auto text-muted-foreground" />
          <h1 className="text-xl font-bold text-foreground">No channel yet</h1>
          <p className="text-muted-foreground">Set up your channel to start uploading videos and shorts.</p>
          <Button onClick={() => navigate('/my-channel')}>Go to My Channel</Button>
        </main>
        <BottomNav />
      </div>
    );
  }

  const filter = (list: UploadItem[]) =>
    q.trim() ? list.filter(i => i.title.toLowerCase().includes(q.trim().toLowerCase())) : list;

  const List = ({ kind, items }: { kind: Kind; items: UploadItem[] }) => (
    <div className="space-y-3">
      {items.length === 0 && <p className="text-sm text-muted-foreground py-6">Nothing here yet.</p>}
      {items.map((item) => {
        const processing = isProcessing(item);
        const published = isPublished(kind, item);
        return (
          <Card key={item.id} variant="elevated" className="p-3 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className={`bg-muted rounded overflow-hidden flex items-center justify-center flex-shrink-0 ${kind === 'shorts' ? 'w-16 h-24' : 'w-28 h-16'}`}>
              {item.thumbnail_url
                ? <img src={item.thumbnail_url} alt={item.title} loading="lazy" className="w-full h-full object-cover" />
                : <Play className="w-5 h-5 text-muted-foreground" />}
            </div>

            <div className="flex-1 min-w-0 space-y-1">
              <p className="text-foreground font-medium text-sm line-clamp-2">{item.title}</p>
              <div className="flex flex-wrap items-center gap-2">
                {processing ? (
                  <Badge variant="secondary" className="gap-1"><Clock className="w-3 h-3" /> Processing</Badge>
                ) : (
                  <Badge variant="outline">Ready</Badge>
                )}
                <Badge variant={published ? 'default' : 'secondary'}>{published ? 'Published' : 'Draft'}</Badge>
                <span className="text-xs text-muted-foreground flex items-center gap-1"><Eye className="w-3 h-3" />{item.view_count || 0}</span>
                <span className="text-xs text-muted-foreground flex items-center gap-1"><Heart className="w-3 h-3" />{item.like_count || 0}</span>
                <span className="text-xs text-muted-foreground">{new Date(item.created_at).toLocaleDateString()}</span>
              </div>
              {item.tags && item.tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {item.tags.slice(0, 5).map(t => <Badge key={t} variant="outline" className="text-[10px]">#{t}</Badge>)}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              {kind === 'videos' && !processing && (
                <Button size="sm" variant="outline" onClick={() => navigate(`/watch/${item.id}`)}>
                  <Play className="w-4 h-4 mr-1" /> Watch
                </Button>
              )}
              <Button size="sm" variant="outline" onClick={() => togglePublish(kind, item)}>
                {published ? <><EyeOff className="w-4 h-4 mr-1" /> Unpublish</> : <><Eye className="w-4 h-4 mr-1" /> Publish</>}
              </Button>
              <Button size="sm" variant="ghost" className="text-destructive" onClick={() => remove(kind, item.id)}>
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </Card>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header />
      <main className="pt-20 px-4 max-w-4xl mx-auto space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Uploads library</h1>
            <p className="text-sm text-muted-foreground">{channel.name} • {videos.length} videos • {shorts.length} shorts</p>
          </div>
          <Button size="sm" onClick={() => navigate('/my-channel')}>
            <Upload className="w-4 h-4 mr-2" /> Upload
          </Button>
        </div>

        <Input placeholder="Search your uploads" value={q} onChange={(e) => setQ(e.target.value)} />

        <Tabs defaultValue="videos">
          <TabsList>
            <TabsTrigger value="videos">Videos</TabsTrigger>
            <TabsTrigger value="shorts">Shorts</TabsTrigger>
          </TabsList>
          <TabsContent value="videos"><List kind="videos" items={filter(videos)} /></TabsContent>
          <TabsContent value="shorts"><List kind="shorts" items={filter(shorts)} /></TabsContent>
        </Tabs>
      </main>
      <BottomNav />
    </div>
  );
};

export default MyChannelUploadsPage;
