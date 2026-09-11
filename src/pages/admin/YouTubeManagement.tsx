import { useEffect, useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import {
  Youtube, Plus, Search, RefreshCw, Check, X, Trash2,
  Eye, Star, ExternalLink, Settings, Tag, Tv, Loader2, ListVideo, CheckSquare,
  Film, VideoIcon
} from 'lucide-react';
import { toast } from 'sonner';

interface YouTubeVideo {
  id: string;
  youtube_video_id: string;
  title: string;
  description: string | null;
  channel_name: string | null;
  channel_url: string | null;
  thumbnail_url: string | null;
  duration: string | null;
  published_at: string | null;
  category: string;
  status: string;
  youtube_view_count: number;
  is_featured: boolean;
  discovery_source: string | null;
  discovery_keyword: string | null;
  created_at: string;
}

interface YouTubeChannel {
  id: string;
  channel_id: string;
  channel_name: string;
  channel_url: string;
  thumbnail_url: string | null;
  is_active: boolean;
  auto_sync: boolean;
  last_synced_at: string | null;
}

interface YouTubeKeyword {
  id: string;
  keyword: string;
  is_active: boolean;
  last_searched_at: string | null;
  video_count: number;
}

interface YouTubePlaylist {
  id: string;
  playlist_id: string;
  playlist_name: string;
  playlist_url: string;
  thumbnail_url: string | null;
  is_active: boolean;
  auto_sync: boolean;
  last_synced_at: string | null;
  video_count: number | null;
}

const CATEGORIES = [
  'Movies', 'Music', 'Community', 'Religion', 'Culture',
  'Quran in Soninke', 'Islamic Lessons', 'Language Learning',
  'History & Culture', 'Songs & Nasheeds', 'Kids Content', 'News & Community', 'Uncategorized'
];

const YouTubeManagement = () => {
  const [videos, setVideos] = useState<YouTubeVideo[]>([]);
  const [channels, setChannels] = useState<YouTubeChannel[]>([]);
  const [keywords, setKeywords] = useState<YouTubeKeyword[]>([]);
  const [playlists, setPlaylists] = useState<YouTubePlaylist[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [newKeyword, setNewKeyword] = useState('');
  const [newChannelUrl, setNewChannelUrl] = useState('');
  const [newPlaylistUrl, setNewPlaylistUrl] = useState('');
  const [addingChannel, setAddingChannel] = useState(false);
  const [addingPlaylist, setAddingPlaylist] = useState(false);
  const [selectedVideos, setSelectedVideos] = useState<Set<string>>(new Set());
  const [bulkLoading, setBulkLoading] = useState(false);

  useEffect(() => {
    fetchAll();
  }, [statusFilter]);

  // Clear selection when filter changes
  useEffect(() => {
    setSelectedVideos(new Set());
  }, [statusFilter]);

  const fetchAll = async () => {
    setLoading(true);
    const [vRes, cRes, kRes, pRes] = await Promise.all([
      supabase.from('youtube_videos').select('*').eq('status', statusFilter).order('created_at', { ascending: false }),
      supabase.from('youtube_channels').select('*').order('channel_name'),
      supabase.from('youtube_keywords').select('*').order('keyword'),
      supabase.from('youtube_playlists').select('*').order('playlist_name'),
    ]);
    setVideos((vRes.data as YouTubeVideo[]) || []);
    setChannels((cRes.data as YouTubeChannel[]) || []);
    setKeywords((kRes.data as YouTubeKeyword[]) || []);
    setPlaylists((pRes.data as YouTubePlaylist[]) || []);
    setLoading(false);
  };

  const callYouTubeSync = async (action: string, params: Record<string, any> = {}) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { toast.error('Please sign in'); return null; }

    const res = await supabase.functions.invoke('youtube-sync', {
      body: { action, ...params },
    });

    if (res.error) {
      toast.error(res.error.message || 'Sync failed');
      return null;
    }
    return res.data;
  };

  const handleSearchKeywords = async () => {
    setSyncing(true);
    const result = await callYouTubeSync('search_keywords', { maxResults: 25 });
    if (result) {
      toast.success(`Imported ${result.imported} videos from keyword search`);
      fetchAll();
    }
    setSyncing(false);
  };

  const handleSyncChannel = async (channelId: string) => {
    setSyncing(true);
    const result = await callYouTubeSync('sync_channel', { channelId });
    if (result) {
      toast.success(`Imported ${result.imported} videos from ${result.channel?.name}`);
      fetchAll();
    }
    setSyncing(false);
  };

  const handleAddChannel = async () => {
    if (!newChannelUrl.trim()) return;
    setAddingChannel(true);

    const result = await callYouTubeSync('resolve_channel', { channelInput: newChannelUrl.trim() });
    if (result && result.id) {
      const { error } = await supabase.from('youtube_channels').insert({
        channel_id: result.id,
        channel_name: result.name,
        channel_url: result.url,
        thumbnail_url: result.thumbnail,
      });
      if (error) {
        if (error.code === '23505') toast.error('Channel already added');
        else toast.error('Failed to add channel');
      } else {
        toast.success(`Added channel: ${result.name}`);
        setNewChannelUrl('');
        fetchAll();
      }
    }
    setAddingChannel(false);
  };

  const handleAddKeyword = async () => {
    if (!newKeyword.trim()) return;
    const { error } = await supabase.from('youtube_keywords').insert({ keyword: newKeyword.trim() });
    if (error) {
      if (error.code === '23505') toast.error('Keyword already exists');
      else toast.error('Failed to add keyword');
    } else {
      toast.success('Keyword added');
      setNewKeyword('');
      fetchAll();
    }
  };

  const updateVideoStatus = async (id: string, status: string) => {
    const { error } = await supabase.from('youtube_videos').update({
      status,
      approved_at: status === 'approved' ? new Date().toISOString() : null,
    }).eq('id', id);
    if (error) toast.error('Failed to update');
    else {
      toast.success(`Video ${status}`);
      fetchAll();
    }
  };

  const updateVideoCategory = async (id: string, category: string) => {
    const { error } = await supabase.from('youtube_videos').update({ category }).eq('id', id);
    if (!error) {
      toast.success('Category updated');
      fetchAll();
    }
  };

  const deleteVideo = async (id: string) => {
    if (!confirm('Delete this video?')) return;
    await supabase.from('youtube_videos').delete().eq('id', id);
    toast.success('Video deleted');
    fetchAll();
  };

  const deleteChannel = async (id: string, channelId: string) => {
    if (!confirm('Remove this channel and all its videos?')) return;
    await callYouTubeSync('delete_channel_videos', { channelId });
    await supabase.from('youtube_channels').delete().eq('id', id);
    toast.success('Channel and its videos removed');
    fetchAll();
  };

  const handleAddPlaylist = async () => {
    if (!newPlaylistUrl.trim()) return;
    setAddingPlaylist(true);

    const result = await callYouTubeSync('resolve_playlist', { playlistInput: newPlaylistUrl.trim() });
    if (result && result.id) {
      const { error } = await supabase.from('youtube_playlists').insert({
        playlist_id: result.id,
        playlist_name: result.name,
        playlist_url: result.url,
        thumbnail_url: result.thumbnail,
      });
      if (error) {
        if (error.code === '23505') toast.error('Playlist already added');
        else toast.error('Failed to add playlist');
      } else {
        toast.success(`Added playlist: ${result.name}`);
        setNewPlaylistUrl('');
        fetchAll();
      }
    }
    setAddingPlaylist(false);
  };

  const handleSyncPlaylist = async (playlistId: string) => {
    setSyncing(true);
    const result = await callYouTubeSync('sync_playlist', { playlistId });
    if (result) {
      toast.success(`Imported ${result.imported} videos from ${result.playlist?.name}`);
      fetchAll();
    }
    setSyncing(false);
  };

  const deletePlaylist = async (id: string) => {
    if (!confirm('Remove this playlist?')) return;
    await supabase.from('youtube_playlists').delete().eq('id', id);
    toast.success('Playlist removed');
    fetchAll();
  };

  const deleteKeyword = async (id: string) => {
    await supabase.from('youtube_keywords').delete().eq('id', id);
    toast.success('Keyword removed');
    fetchAll();
  };

  const toggleKeyword = async (id: string, isActive: boolean) => {
    await supabase.from('youtube_keywords').update({ is_active: !isActive }).eq('id', id);
    fetchAll();
  };

  // Multi-select handlers
  const toggleVideoSelection = (id: string) => {
    setSelectedVideos(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedVideos.size === filteredVideos.length) {
      setSelectedVideos(new Set());
    } else {
      setSelectedVideos(new Set(filteredVideos.map(v => v.id)));
    }
  };

  const bulkUpdateStatus = async (status: string) => {
    if (selectedVideos.size === 0) return;
    setBulkLoading(true);
    const ids = Array.from(selectedVideos);
    const { error } = await supabase.from('youtube_videos').update({
      status,
      approved_at: status === 'approved' ? new Date().toISOString() : null,
    }).in('id', ids);

    if (error) {
      toast.error('Failed to update videos');
    } else {
      toast.success(`${ids.length} video(s) ${status}`);
      setSelectedVideos(new Set());
      fetchAll();
    }
    setBulkLoading(false);
  };

  const bulkDelete = async () => {
    if (selectedVideos.size === 0) return;
    if (!confirm(`Delete ${selectedVideos.size} selected video(s)?`)) return;
    setBulkLoading(true);
    const ids = Array.from(selectedVideos);
    await supabase.from('youtube_videos').delete().in('id', ids);
    toast.success(`${ids.length} video(s) deleted`);
    setSelectedVideos(new Set());
    fetchAll();
    setBulkLoading(false);
  };

  const addToShorts = async (video: YouTubeVideo) => {
    const { error } = await supabase.from('shorts').insert({
      title: video.title,
      description: video.description,
      video_url: `https://www.youtube.com/watch?v=${video.youtube_video_id}`,
      thumbnail_url: video.thumbnail_url,
      category: video.category?.toLowerCase() || 'general',
      creator_name: video.channel_name,
      is_visible: true,
    });
    if (error) {
      toast.error(error.message);
    } else {
      toast.success('Added to Shorts!');
    }
  };

  const addToContent = async (video: YouTubeVideo) => {
    const { error } = await supabase.from('videos').insert({
      title: video.title,
      description: video.description,
      video_url: `https://www.youtube.com/watch?v=${video.youtube_video_id}`,
      thumbnail_url: video.thumbnail_url,
      category: video.category || 'Uncategorized',
      duration: video.duration,
      status: 'published',
    });
    if (error) {
      toast.error(error.message);
    } else {
      toast.success('Added to Content library!');
    }
  };

  const bulkAddToShorts = async () => {
    if (selectedVideos.size === 0) return;
    setBulkLoading(true);
    const selected = filteredVideos.filter(v => selectedVideos.has(v.id));
    let count = 0;
    for (const video of selected) {
      const { error } = await supabase.from('shorts').insert({
        title: video.title,
        description: video.description,
        video_url: `https://www.youtube.com/watch?v=${video.youtube_video_id}`,
        thumbnail_url: video.thumbnail_url,
        category: video.category?.toLowerCase() || 'general',
        creator_name: video.channel_name,
        is_visible: true,
      });
      if (!error) count++;
    }
    toast.success(`${count} video(s) added to Shorts`);
    setSelectedVideos(new Set());
    setBulkLoading(false);
  };

  const bulkAddToContent = async () => {
    if (selectedVideos.size === 0) return;
    setBulkLoading(true);
    const selected = filteredVideos.filter(v => selectedVideos.has(v.id));
    let count = 0;
    for (const video of selected) {
      const { error } = await supabase.from('videos').insert({
        title: video.title,
        description: video.description,
        video_url: `https://www.youtube.com/watch?v=${video.youtube_video_id}`,
        thumbnail_url: video.thumbnail_url,
        category: video.category || 'Uncategorized',
        duration: video.duration,
        status: 'published',
      });
      if (!error) count++;
    }
    toast.success(`${count} video(s) added to Content`);
    setSelectedVideos(new Set());
    setBulkLoading(false);
  };

  const filteredVideos = videos.filter(v =>
    v.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Youtube className="w-7 h-7 text-red-500" />
              YouTube Discovery
            </h1>
            <p className="text-muted-foreground">Discover and manage Soninke videos from YouTube</p>
          </div>
          <Button onClick={handleSearchKeywords} disabled={syncing}>
            {syncing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-2" />}
            Sync Keywords
          </Button>
        </div>

        <Tabs defaultValue="videos">
          <TabsList>
            <TabsTrigger value="videos">Videos ({videos.length})</TabsTrigger>
            <TabsTrigger value="channels">Channels ({channels.length})</TabsTrigger>
            <TabsTrigger value="playlists">Playlists ({playlists.length})</TabsTrigger>
            <TabsTrigger value="keywords">Keywords ({keywords.length})</TabsTrigger>
          </TabsList>

          {/* VIDEOS TAB */}
          <TabsContent value="videos" className="space-y-4">
            <Card variant="elevated" className="p-4">
              <div className="flex flex-wrap gap-4">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input placeholder="Search videos..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pl-10" />
                </div>
                <div className="flex gap-2">
                  {['pending', 'approved', 'rejected'].map(s => (
                    <Button key={s} variant={statusFilter === s ? 'default' : 'outline'} size="sm" onClick={() => setStatusFilter(s)} className="capitalize">
                      {s}
                    </Button>
                  ))}
                </div>
              </div>
            </Card>

            {/* Select All Bar */}
            {filteredVideos.length > 0 && (
              <Card variant="elevated" className="p-3">
                <div className="flex items-center gap-3">
                  <Checkbox
                    checked={selectedVideos.size === filteredVideos.length && filteredVideos.length > 0}
                    onCheckedChange={toggleSelectAll}
                  />
                  <span className="text-sm text-muted-foreground">
                    {selectedVideos.size > 0
                      ? `${selectedVideos.size} of ${filteredVideos.length} selected`
                      : `Select all (${filteredVideos.length})`}
                  </span>
                  {selectedVideos.size > 0 && (
                    <Button size="sm" variant="ghost" onClick={() => setSelectedVideos(new Set())} className="ml-auto text-xs">
                      Clear selection
                    </Button>
                  )}
                </div>
              </Card>
            )}

            {/* Sticky Bulk Actions Bar */}
            {selectedVideos.size > 0 && (
              <div className="sticky top-0 z-20">
                <Card variant="elevated" className="p-3 border-primary/50 bg-primary/5 shadow-lg">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-sm font-semibold text-primary">
                      {selectedVideos.size} video(s) selected
                    </span>
                    <div className="flex items-center gap-2 flex-wrap">
                      {statusFilter !== 'approved' && (
                        <Button size="sm" onClick={() => bulkUpdateStatus('approved')} disabled={bulkLoading}>
                          {bulkLoading ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Check className="w-3 h-3 mr-1" />}
                          Approve
                        </Button>
                      )}
                      {statusFilter !== 'rejected' && (
                        <Button size="sm" variant="outline" onClick={() => bulkUpdateStatus('rejected')} disabled={bulkLoading}>
                          <X className="w-3 h-3 mr-1" />
                          Reject
                        </Button>
                      )}
                      <Button size="sm" variant="secondary" onClick={bulkAddToShorts} disabled={bulkLoading} className="bg-accent/20 hover:bg-accent/30 font-semibold">
                        {bulkLoading ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Film className="w-3 h-3 mr-1" />}
                        Add to Shorts ({selectedVideos.size})
                      </Button>
                      <Button size="sm" variant="secondary" onClick={bulkAddToContent} disabled={bulkLoading}>
                        <VideoIcon className="w-3 h-3 mr-1" />
                        Add to Content ({selectedVideos.size})
                      </Button>
                      <Button size="sm" variant="destructive" onClick={bulkDelete} disabled={bulkLoading}>
                        <Trash2 className="w-3 h-3 mr-1" />
                        Delete
                      </Button>
                    </div>
                  </div>
                </Card>
              </div>
            )}

            {loading ? (
              <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-muted-foreground" /></div>
            ) : filteredVideos.length === 0 ? (
              <Card variant="elevated" className="p-12 text-center">
                <Youtube className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-semibold text-foreground">No {statusFilter} videos</h3>
                <p className="text-muted-foreground mt-1">Run a keyword sync to discover videos</p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredVideos.map(video => (
                  <Card key={video.id} variant="interactive" className={`overflow-hidden ${selectedVideos.has(video.id) ? 'ring-2 ring-primary' : ''}`}>
                    <div className="aspect-video bg-muted relative">
                      {video.thumbnail_url ? (
                        <img src={video.thumbnail_url} alt={video.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center"><Youtube className="w-12 h-12 text-muted-foreground" /></div>
                      )}
                      {video.duration && (
                        <span className="absolute bottom-2 right-2 px-2 py-0.5 bg-background/80 text-foreground text-xs rounded">{video.duration}</span>
                      )}
                      <Badge className="absolute top-2 right-2 capitalize" variant={video.status === 'approved' ? 'default' : 'secondary'}>{video.status}</Badge>
                      {/* Selection checkbox */}
                      <div className="absolute top-2 left-2" onClick={e => e.stopPropagation()}>
                        <Checkbox
                          checked={selectedVideos.has(video.id)}
                          onCheckedChange={() => toggleVideoSelection(video.id)}
                          className="bg-background/80 border-background/50"
                        />
                      </div>
                    </div>
                    <div className="p-4 space-y-3">
                      <h3 className="font-semibold text-foreground line-clamp-2 text-sm">{video.title}</h3>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        {video.channel_name && (
                          <a href={video.channel_url || '#'} target="_blank" rel="noopener noreferrer" className="hover:text-primary flex items-center gap-1">
                            <Tv className="w-3 h-3" /> {video.channel_name}
                          </a>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <select
                          value={video.category}
                          onChange={e => updateVideoCategory(video.id, e.target.value)}
                          className="text-xs px-2 py-1 rounded border border-border bg-background text-foreground"
                        >
                          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {video.status === 'pending' && (
                          <>
                            <Button size="sm" onClick={() => updateVideoStatus(video.id, 'approved')}><Check className="w-3 h-3 mr-1" /> Approve</Button>
                            <Button size="sm" variant="outline" onClick={() => updateVideoStatus(video.id, 'rejected')}><X className="w-3 h-3 mr-1" /> Reject</Button>
                          </>
                        )}
                        {video.status === 'approved' && (
                          <Button size="sm" variant="outline" onClick={() => updateVideoStatus(video.id, 'pending')}>Unpublish</Button>
                        )}
                        <Button size="sm" variant="secondary" onClick={() => addToShorts(video)} title="Add to Shorts">
                          <Film className="w-3 h-3 mr-1" /> Shorts
                        </Button>
                        <Button size="sm" variant="secondary" onClick={() => addToContent(video)} title="Add to Content">
                          <VideoIcon className="w-3 h-3 mr-1" /> Content
                        </Button>
                        <a href={`https://youtube.com/watch?v=${video.youtube_video_id}`} target="_blank" rel="noopener noreferrer">
                          <Button size="sm" variant="ghost"><ExternalLink className="w-3 h-3" /></Button>
                        </a>
                        <Button size="sm" variant="ghost" className="text-destructive" onClick={() => deleteVideo(video.id)}><Trash2 className="w-3 h-3" /></Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* CHANNELS TAB */}
          <TabsContent value="channels" className="space-y-4">
            <Card variant="elevated" className="p-4">
              <h3 className="font-semibold text-foreground mb-3">Add YouTube Channel</h3>
              <div className="flex gap-3">
                <Input
                  placeholder="Paste YouTube channel URL or handle (e.g. @ChannelName)"
                  value={newChannelUrl}
                  onChange={e => setNewChannelUrl(e.target.value)}
                  className="flex-1"
                />
                <Button onClick={handleAddChannel} disabled={addingChannel}>
                  {addingChannel ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4 mr-1" />}
                  Add
                </Button>
              </div>
            </Card>

            {channels.length === 0 ? (
              <Card variant="elevated" className="p-12 text-center">
                <Tv className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-semibold text-foreground">No channels added</h3>
                <p className="text-muted-foreground mt-1">Add Soninke YouTube channels to import their videos</p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {channels.map(ch => (
                  <Card key={ch.id} variant="elevated" className="p-4">
                    <div className="flex items-start gap-3">
                      {ch.thumbnail_url && <img src={ch.thumbnail_url} className="w-12 h-12 rounded-full" alt={ch.channel_name} />}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-foreground truncate">{ch.channel_name}</h3>
                        <p className="text-xs text-muted-foreground">
                          {ch.last_synced_at ? `Last synced: ${new Date(ch.last_synced_at).toLocaleDateString()}` : 'Never synced'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button size="sm" variant="outline" onClick={() => handleSyncChannel(ch.channel_id)} disabled={syncing}>
                          <RefreshCw className="w-3 h-3" />
                        </Button>
                        <Button size="sm" variant="ghost" className="text-destructive" onClick={() => deleteChannel(ch.id, ch.channel_id)}>
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* KEYWORDS TAB */}
          <TabsContent value="keywords" className="space-y-4">
            <Card variant="elevated" className="p-4">
              <h3 className="font-semibold text-foreground mb-3">Add Search Keyword</h3>
              <div className="flex gap-3">
                <Input placeholder="Enter keyword (e.g. Soninke music)" value={newKeyword} onChange={e => setNewKeyword(e.target.value)} className="flex-1" />
                <Button onClick={handleAddKeyword}><Plus className="w-4 h-4 mr-1" /> Add</Button>
              </div>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {keywords.map(kw => (
                <Card key={kw.id} variant="elevated" className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Tag className="w-4 h-4 text-muted-foreground" />
                    <div>
                      <p className="font-medium text-foreground">{kw.keyword}</p>
                      <p className="text-xs text-muted-foreground">
                        {kw.video_count} videos • {kw.last_searched_at ? `Searched ${new Date(kw.last_searched_at).toLocaleDateString()}` : 'Never searched'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch checked={kw.is_active} onCheckedChange={() => toggleKeyword(kw.id, kw.is_active)} />
                    <Button size="sm" variant="ghost" className="text-destructive" onClick={() => deleteKeyword(kw.id)}>
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* PLAYLISTS TAB */}
          <TabsContent value="playlists" className="space-y-4">
            <Card variant="elevated" className="p-4">
              <h3 className="font-semibold text-foreground mb-3">Add YouTube Playlist</h3>
              <div className="flex gap-3">
                <Input
                  placeholder="Paste YouTube playlist URL (e.g. https://youtube.com/playlist?list=...)"
                  value={newPlaylistUrl}
                  onChange={e => setNewPlaylistUrl(e.target.value)}
                  className="flex-1"
                />
                <Button onClick={handleAddPlaylist} disabled={addingPlaylist}>
                  {addingPlaylist ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4 mr-1" />}
                  Add
                </Button>
              </div>
            </Card>

            {playlists.length === 0 ? (
              <Card variant="elevated" className="p-12 text-center">
                <ListVideo className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-semibold text-foreground">No playlists added</h3>
                <p className="text-muted-foreground mt-1">Add YouTube playlists to import their videos</p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {playlists.map(pl => (
                  <Card key={pl.id} variant="elevated" className="p-4">
                    <div className="flex items-start gap-3">
                      {pl.thumbnail_url && <img src={pl.thumbnail_url} className="w-12 h-12 rounded" alt={pl.playlist_name} />}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-foreground truncate">{pl.playlist_name}</h3>
                        <p className="text-xs text-muted-foreground">
                          {pl.video_count || 0} videos • {pl.last_synced_at ? `Synced ${new Date(pl.last_synced_at).toLocaleDateString()}` : 'Never synced'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button size="sm" variant="outline" onClick={() => handleSyncPlaylist(pl.playlist_id)} disabled={syncing}>
                          <RefreshCw className="w-3 h-3" />
                        </Button>
                        <Button size="sm" variant="ghost" className="text-destructive" onClick={() => deletePlaylist(pl.id)}>
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
};

export default YouTubeManagement;
