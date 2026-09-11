import { useEffect, useState, useRef } from 'react';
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
  Plus, Search, Edit, Trash2, Eye, Star, RefreshCw,
  BookOpen, Headphones, GraduationCap, Play,
  Tv, Tag, ListVideo, Loader2, ExternalLink,
  Upload, Music, Check, X, Film, VideoIcon
} from 'lucide-react';
import { toast } from 'sonner';
import ReligionBannerManager from '@/components/admin/ReligionBannerManager';
import IslamicEventsManager from '@/components/admin/IslamicEventsManager';

interface Video {
  id: string;
  title: string;
  description: string | null;
  category: string;
  sub_category: string | null;
  status: string;
  is_featured: boolean;
  view_count: number;
  like_count: number;
  thumbnail_url: string | null;
  video_url: string | null;
  created_at: string;
}

interface ReligionChannel {
  id: string;
  channel_id: string;
  channel_name: string;
  channel_url: string;
  thumbnail_url: string | null;
  is_active: boolean;
  last_synced_at: string | null;
}

interface ReligionKeyword {
  id: string;
  keyword: string;
  is_active: boolean;
  last_searched_at: string | null;
  video_count: number;
}

interface ReligionPlaylist {
  id: string;
  playlist_id: string;
  playlist_name: string;
  playlist_url: string;
  thumbnail_url: string | null;
  is_active: boolean;
  last_synced_at: string | null;
  video_count: number | null;
}

const getYouTubeVideoId = (url: string): string | null => {
  if (!url) return null;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
    /youtube\.com\/shorts\/([^&\n?#]+)/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
};

const getYouTubeThumbnail = (videoUrl: string): string | null => {
  const videoId = getYouTubeVideoId(videoUrl);
  return videoId ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` : null;
};

const getDisplayThumbnail = (video: Video): string | null => {
  if (video.thumbnail_url) return video.thumbnail_url;
  if (video.video_url) return getYouTubeThumbnail(video.video_url);
  return null;
};

const subCategories = [
  { value: 'quran', label: 'Quran', icon: BookOpen },
  { value: 'audio', label: 'Audio/Nasheeds', icon: Headphones },
  { value: 'lessons', label: 'Lessons', icon: GraduationCap },
  { value: 'lectures', label: 'Lectures', icon: Play },
];

const statusColors: Record<string, string> = {
  draft: 'bg-muted text-muted-foreground',
  pending: 'bg-amber-500/20 text-amber-500',
  published: 'bg-green-500/20 text-green-500',
  archived: 'bg-destructive/20 text-destructive',
};

const ReligionManagement = () => {
  // Content tab state
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [subCategoryFilter, setSubCategoryFilter] = useState('all');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkLoading, setBulkLoading] = useState(false);
  const [editingVideo, setEditingVideo] = useState<Video | null>(null);
  const [uploadForm, setUploadForm] = useState({
    title: '', description: '', sub_category: 'quran', video_url: '', thumbnail_url: '',
  });

  // Discovery tab state
  const [channels, setChannels] = useState<ReligionChannel[]>([]);
  const [keywords, setKeywords] = useState<ReligionKeyword[]>([]);
  const [playlists, setPlaylists] = useState<ReligionPlaylist[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [newChannelUrl, setNewChannelUrl] = useState('');
  const [newKeyword, setNewKeyword] = useState('');
  const [newPlaylistUrl, setNewPlaylistUrl] = useState('');
  const [addingChannel, setAddingChannel] = useState(false);
  const [addingPlaylist, setAddingPlaylist] = useState(false);

  // Audio upload state
  const [uploading, setUploading] = useState(false);
  const audioFileRef = useRef<HTMLInputElement>(null);
  const [audioForm, setAudioForm] = useState({
    title: '', description: '', sub_category: 'audio',
  });

  useEffect(() => {
    fetchContent();
    fetchDiscovery();
  }, [statusFilter, subCategoryFilter]);

  const fetchContent = async () => {
    setLoading(true);
    let query = supabase.from('videos').select('*').eq('category', 'religion').order('created_at', { ascending: false });
    if (statusFilter !== 'all') query = query.eq('status', statusFilter);
    if (subCategoryFilter !== 'all') query = query.eq('sub_category', subCategoryFilter);
    const { data, error } = await query;
    if (error) toast.error('Failed to fetch content');
    else setVideos(data || []);
    setLoading(false);
  };

  const fetchDiscovery = async () => {
    const [cRes, kRes, pRes] = await Promise.all([
      supabase.from('religion_channels').select('*').order('channel_name'),
      supabase.from('religion_keywords').select('*').order('keyword'),
      supabase.from('religion_playlists').select('*').order('playlist_name'),
    ]);
    setChannels((cRes.data as ReligionChannel[]) || []);
    setKeywords((kRes.data as ReligionKeyword[]) || []);
    setPlaylists((pRes.data as ReligionPlaylist[]) || []);
  };

  // Edge function caller
  const callReligionSync = async (action: string, params: Record<string, any> = {}) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { toast.error('Please sign in'); return null; }
    const res = await supabase.functions.invoke('religion-sync', { body: { action, ...params } });
    if (res.error) { toast.error(res.error.message || 'Sync failed'); return null; }
    return res.data;
  };

  // ========== Content CRUD ==========
  const handleUpload = async () => {
    if (!uploadForm.title || !uploadForm.sub_category) { toast.error('Please fill in required fields'); return; }
    const { error } = await supabase.from('videos').insert({
      title: uploadForm.title, description: uploadForm.description,
      category: 'religion', sub_category: uploadForm.sub_category,
      video_url: uploadForm.video_url, thumbnail_url: uploadForm.thumbnail_url || null, status: 'draft',
    });
    if (error) toast.error('Failed to upload content');
    else { toast.success('Content uploaded'); closeModal(); fetchContent(); }
  };

  const handleEdit = (video: Video) => {
    setEditingVideo(video);
    setUploadForm({
      title: video.title, description: video.description || '',
      sub_category: video.sub_category || 'quran',
      video_url: video.video_url || '', thumbnail_url: video.thumbnail_url || '',
    });
  };

  const handleUpdate = async () => {
    if (!editingVideo || !uploadForm.title) { toast.error('Please fill in required fields'); return; }
    const { error } = await supabase.from('videos').update({
      title: uploadForm.title, description: uploadForm.description,
      sub_category: uploadForm.sub_category,
      video_url: uploadForm.video_url, thumbnail_url: uploadForm.thumbnail_url || null,
    }).eq('id', editingVideo.id);
    if (error) toast.error('Failed to update');
    else { toast.success('Content updated'); closeModal(); fetchContent(); }
  };

  const closeModal = () => {
    setShowUploadModal(false);
    setEditingVideo(null);
    setUploadForm({ title: '', description: '', sub_category: 'quran', video_url: '', thumbnail_url: '' });
  };

  const updateVideoStatus = async (videoId: string, status: string) => {
    const { error } = await supabase.from('videos').update({ status, published_at: status === 'published' ? new Date().toISOString() : null }).eq('id', videoId);
    if (error) toast.error('Failed to update');
    else { toast.success(`Content ${status}`); fetchContent(); }
  };

  const toggleFeatured = async (videoId: string, isFeatured: boolean) => {
    const { error } = await supabase.from('videos').update({ is_featured: !isFeatured }).eq('id', videoId);
    if (error) toast.error('Failed to update');
    else { toast.success(isFeatured ? 'Removed from featured' : 'Added to featured'); fetchContent(); }
  };

  const deleteVideo = async (videoId: string) => {
    if (!confirm('Delete this content?')) return;
    const { error } = await supabase.from('videos').delete().eq('id', videoId);
    if (error) toast.error('Failed to delete');
    else { toast.success('Deleted'); fetchContent(); }
  };

  // ========== Discovery ==========
  const handleSearchKeywords = async () => {
    setSyncing(true);
    const result = await callReligionSync('search_keywords', { maxResults: 25 });
    if (result) { toast.success(`Imported ${result.imported} videos`); fetchContent(); fetchDiscovery(); }
    setSyncing(false);
  };

  const handleAddChannel = async () => {
    if (!newChannelUrl.trim()) return;
    setAddingChannel(true);
    const result = await callReligionSync('resolve_channel', { channelInput: newChannelUrl.trim() });
    if (result && result.id) {
      const { error } = await supabase.from('religion_channels').insert({
        channel_id: result.id, channel_name: result.name,
        channel_url: result.url, thumbnail_url: result.thumbnail,
      });
      if (error) toast.error(error.code === '23505' ? 'Channel already added' : 'Failed to add');
      else { toast.success(`Added: ${result.name}`); setNewChannelUrl(''); fetchDiscovery(); }
    }
    setAddingChannel(false);
  };

  const handleSyncChannel = async (channelId: string) => {
    setSyncing(true);
    const result = await callReligionSync('sync_channel', { channelId });
    if (result) { toast.success(`Imported ${result.imported} videos from ${result.channel?.name}`); fetchContent(); fetchDiscovery(); }
    setSyncing(false);
  };

  const deleteChannel = async (id: string) => {
    if (!confirm('Remove this channel?')) return;
    await supabase.from('religion_channels').delete().eq('id', id);
    toast.success('Channel removed');
    fetchDiscovery();
  };

  const handleAddKeyword = async () => {
    if (!newKeyword.trim()) return;
    const { error } = await supabase.from('religion_keywords').insert({ keyword: newKeyword.trim() });
    if (error) toast.error(error.code === '23505' ? 'Keyword exists' : 'Failed to add');
    else { toast.success('Keyword added'); setNewKeyword(''); fetchDiscovery(); }
  };

  const deleteKeyword = async (id: string) => {
    await supabase.from('religion_keywords').delete().eq('id', id);
    toast.success('Keyword removed');
    fetchDiscovery();
  };

  const toggleKeyword = async (id: string, isActive: boolean) => {
    await supabase.from('religion_keywords').update({ is_active: !isActive }).eq('id', id);
    fetchDiscovery();
  };

  const handleAddPlaylist = async () => {
    if (!newPlaylistUrl.trim()) return;
    setAddingPlaylist(true);
    const result = await callReligionSync('resolve_playlist', { playlistInput: newPlaylistUrl.trim() });
    if (result && result.id) {
      const { error } = await supabase.from('religion_playlists').insert({
        playlist_id: result.id, playlist_name: result.name,
        playlist_url: result.url, thumbnail_url: result.thumbnail,
      });
      if (error) toast.error(error.code === '23505' ? 'Playlist already added' : 'Failed to add');
      else { toast.success(`Added: ${result.name}`); setNewPlaylistUrl(''); fetchDiscovery(); }
    }
    setAddingPlaylist(false);
  };

  const handleSyncPlaylist = async (playlistId: string) => {
    setSyncing(true);
    const result = await callReligionSync('sync_playlist', { playlistId });
    if (result) { toast.success(`Imported ${result.imported} videos`); fetchContent(); fetchDiscovery(); }
    setSyncing(false);
  };

  const deletePlaylist = async (id: string) => {
    if (!confirm('Remove this playlist?')) return;
    await supabase.from('religion_playlists').delete().eq('id', id);
    toast.success('Playlist removed');
    fetchDiscovery();
  };

  // ========== Audio Upload ==========
  const handleAudioUpload = async () => {
    const file = audioFileRef.current?.files?.[0];
    if (!file || !audioForm.title) { toast.error('Please provide title and audio file'); return; }

    setUploading(true);
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from('religion-audio')
      .upload(fileName, file);

    if (uploadError) {
      toast.error('Failed to upload audio');
      setUploading(false);
      return;
    }

    const { data: urlData } = supabase.storage.from('religion-audio').getPublicUrl(fileName);

    const { error } = await supabase.from('videos').insert({
      title: audioForm.title,
      description: audioForm.description,
      category: 'religion',
      sub_category: audioForm.sub_category,
      video_url: urlData.publicUrl,
      status: 'draft',
    });

    if (error) toast.error('Failed to save audio');
    else {
      toast.success('Audio uploaded successfully');
      setAudioForm({ title: '', description: '', sub_category: 'audio' });
      if (audioFileRef.current) audioFileRef.current.value = '';
      fetchContent();
    }
    setUploading(false);
  };

  const filteredVideos = videos.filter(v => v.title.toLowerCase().includes(searchQuery.toLowerCase()));

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredVideos.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredVideos.map(v => v.id)));
    }
  };

  const handleBulkPublish = async () => {
    if (selectedIds.size === 0) return;
    setBulkLoading(true);
    const { error } = await supabase.from('videos').update({ status: 'published', published_at: new Date().toISOString() }).in('id', Array.from(selectedIds));
    if (error) toast.error('Failed to publish');
    else { toast.success(`Published ${selectedIds.size} items`); setSelectedIds(new Set()); fetchContent(); }
    setBulkLoading(false);
  };

  const handleBulkArchive = async () => {
    if (selectedIds.size === 0) return;
    setBulkLoading(true);
    const { error } = await supabase.from('videos').update({ status: 'archived' }).in('id', Array.from(selectedIds));
    if (error) toast.error('Failed to archive');
    else { toast.success(`Archived ${selectedIds.size} items`); setSelectedIds(new Set()); fetchContent(); }
    setBulkLoading(false);
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    if (!confirm(`Delete ${selectedIds.size} items?`)) return;
    setBulkLoading(true);
    const { error } = await supabase.from('videos').delete().in('id', Array.from(selectedIds));
    if (error) toast.error('Failed to delete');
    else { toast.success(`Deleted ${selectedIds.size} items`); setSelectedIds(new Set()); fetchContent(); }
    setBulkLoading(false);
  };
  const getSubCategoryIcon = (sub: string | null) => subCategories.find(c => c.value === sub)?.icon || BookOpen;
  const getSubCategoryLabel = (sub: string | null) => subCategories.find(c => c.value === sub)?.label || 'Unknown';

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <BookOpen className="w-7 h-7 text-emerald-500" />
              Religion Content
            </h1>
            <p className="text-muted-foreground">Manage Quran, audio, lessons & YouTube discovery</p>
          </div>
        </div>

        <Tabs defaultValue="content">
          <TabsList>
            <TabsTrigger value="content">Content ({videos.length})</TabsTrigger>
            <TabsTrigger value="channels">Channels ({channels.length})</TabsTrigger>
            <TabsTrigger value="playlists">Playlists ({playlists.length})</TabsTrigger>
            <TabsTrigger value="keywords">Keywords ({keywords.length})</TabsTrigger>
            <TabsTrigger value="audio">Upload Audio</TabsTrigger>
            <TabsTrigger value="banners">Banners</TabsTrigger>
            <TabsTrigger value="events">Events</TabsTrigger>
          </TabsList>

          {/* ========== CONTENT TAB ========== */}
          <TabsContent value="content" className="space-y-4">
            <div className="flex items-center justify-between">
              <Tabs value={subCategoryFilter} onValueChange={setSubCategoryFilter}>
                <TabsList className="grid grid-cols-5 w-full max-w-xl">
                  <TabsTrigger value="all">All</TabsTrigger>
                  {subCategories.map(cat => (
                    <TabsTrigger key={cat.value} value={cat.value} className="flex items-center gap-1">
                      <cat.icon className="w-4 h-4" />
                      <span className="hidden sm:inline">{cat.label}</span>
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
              <Button onClick={() => setShowUploadModal(true)}>
                <Plus className="w-4 h-4 mr-2" /> Add Content
              </Button>
            </div>

            <Card variant="elevated" className="p-4">
              <div className="flex flex-wrap gap-4 items-center">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input placeholder="Search content..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pl-10" />
                </div>
                <div className="flex gap-2">
                  {['all', 'draft', 'published', 'archived'].map(s => (
                    <Button key={s} variant={statusFilter === s ? 'default' : 'outline'} size="sm" onClick={() => setStatusFilter(s)} className="capitalize">{s}</Button>
                  ))}
                </div>
              </div>
              {filteredVideos.length > 0 && (
                <div className="flex items-center gap-3 mt-4 pt-4 border-t border-border">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={selectedIds.size === filteredVideos.length && filteredVideos.length > 0}
                      onCheckedChange={toggleSelectAll}
                    />
                    <span className="text-sm text-muted-foreground">
                      {selectedIds.size > 0 ? `${selectedIds.size} selected` : 'Select all'}
                    </span>
                  </div>
                  {selectedIds.size > 0 && (
                    <div className="flex items-center gap-2 ml-auto">
                      <Button size="sm" onClick={handleBulkPublish} disabled={bulkLoading}>
                        {bulkLoading ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Check className="w-4 h-4 mr-1" />}
                        Publish ({selectedIds.size})
                      </Button>
                      <Button size="sm" variant="outline" onClick={handleBulkArchive} disabled={bulkLoading}>
                        Archive ({selectedIds.size})
                      </Button>
                      <Button size="sm" variant="destructive" onClick={handleBulkDelete} disabled={bulkLoading}>
                        <Trash2 className="w-4 h-4 mr-1" /> Delete
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {loading ? (
                Array(6).fill(0).map((_, i) => (
                  <Card key={i} variant="elevated" className="p-4 animate-pulse">
                    <div className="aspect-video bg-muted rounded-lg mb-3" />
                    <div className="h-4 bg-muted rounded w-3/4 mb-2" />
                    <div className="h-3 bg-muted rounded w-1/2" />
                  </Card>
                ))
              ) : filteredVideos.length > 0 ? (
                filteredVideos.map(video => {
                  const SubCatIcon = getSubCategoryIcon(video.sub_category);
                  return (
                    <Card key={video.id} variant="interactive" className={`overflow-hidden ${selectedIds.has(video.id) ? 'ring-2 ring-primary' : ''}`}>
                      <div className="aspect-video bg-muted relative">
                        <div className="absolute top-2 left-2 z-10">
                          <Checkbox
                            checked={selectedIds.has(video.id)}
                            onCheckedChange={() => toggleSelect(video.id)}
                            className="bg-background/80 backdrop-blur-sm"
                          />
                        </div>
                        {getDisplayThumbnail(video) ? (
                          <img src={getDisplayThumbnail(video)!} alt={video.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-muted">
                            <SubCatIcon className="w-12 h-12 text-muted-foreground" />
                          </div>
                        )}
                        <span className="absolute top-2 left-8 px-2 py-1 bg-primary text-primary-foreground text-xs font-medium rounded flex items-center gap-1">
                          <SubCatIcon className="w-3 h-3" /> {getSubCategoryLabel(video.sub_category)}
                        </span>
                        {video.is_featured && (
                          <span className="absolute bottom-2 left-2 px-2 py-1 bg-accent text-accent-foreground text-xs font-bold rounded">FEATURED</span>
                        )}
                        <span className={`absolute top-2 right-2 px-2 py-1 text-xs font-medium rounded capitalize ${statusColors[video.status]}`}>{video.status}</span>
                      </div>
                      <div className="p-4">
                        <h3 className="font-semibold text-foreground line-clamp-1">{video.title}</h3>
                        <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1"><Eye className="w-3 h-3" /> {video.view_count}</span>
                          <span>{new Date(video.created_at).toLocaleDateString()}</span>
                        </div>
                        <div className="flex items-center gap-2 mt-4">
                          {video.status === 'draft' && <Button size="sm" onClick={() => updateVideoStatus(video.id, 'published')}>Publish</Button>}
                          {video.status === 'published' && <Button size="sm" variant="outline" onClick={() => updateVideoStatus(video.id, 'archived')}>Archive</Button>}
                          <Button size="sm" variant="ghost" onClick={() => handleEdit(video)}><Edit className="w-4 h-4" /></Button>
                          <Button size="sm" variant="ghost" onClick={() => toggleFeatured(video.id, video.is_featured)}>
                            <Star className={`w-4 h-4 ${video.is_featured ? 'fill-accent text-accent' : ''}`} />
                          </Button>
                          <Button size="sm" variant="ghost" className="text-destructive" onClick={() => deleteVideo(video.id)}><Trash2 className="w-4 h-4" /></Button>
                        </div>
                      </div>
                    </Card>
                  );
                })
              ) : (
                <Card variant="elevated" className="col-span-full p-12 text-center">
                  <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="font-semibold text-foreground">No content found</h3>
                  <p className="text-muted-foreground mt-1">Add content or sync from YouTube</p>
                  <Button className="mt-4" onClick={() => setShowUploadModal(true)}>
                    <Plus className="w-4 h-4 mr-2" /> Add Content
                  </Button>
                </Card>
              )}
            </div>
          </TabsContent>

          {/* ========== CHANNELS TAB ========== */}
          <TabsContent value="channels" className="space-y-4">
            <Card variant="elevated" className="p-4">
              <h3 className="font-semibold text-foreground mb-3">Add YouTube Channel</h3>
              <p className="text-sm text-muted-foreground mb-3">Add Islamic/Quran YouTube channels to import their videos into religion content.</p>
              <div className="flex gap-3">
                <Input placeholder="Paste YouTube channel URL or handle (e.g. @ChannelName)" value={newChannelUrl} onChange={e => setNewChannelUrl(e.target.value)} className="flex-1" />
                <Button onClick={handleAddChannel} disabled={addingChannel}>
                  {addingChannel ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4 mr-1" />} Add
                </Button>
              </div>
            </Card>

            {channels.length === 0 ? (
              <Card variant="elevated" className="p-12 text-center">
                <Tv className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-semibold text-foreground">No channels added</h3>
                <p className="text-muted-foreground mt-1">Add Islamic YouTube channels to import their videos</p>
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
                        <Button size="sm" variant="ghost" className="text-destructive" onClick={() => deleteChannel(ch.id)}>
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* ========== PLAYLISTS TAB ========== */}
          <TabsContent value="playlists" className="space-y-4">
            <Card variant="elevated" className="p-4">
              <h3 className="font-semibold text-foreground mb-3">Add YouTube Playlist</h3>
              <p className="text-sm text-muted-foreground mb-3">Add Islamic/Quran playlists to import their videos.</p>
              <div className="flex gap-3">
                <Input placeholder="Paste YouTube playlist URL (e.g. https://youtube.com/playlist?list=...)" value={newPlaylistUrl} onChange={e => setNewPlaylistUrl(e.target.value)} className="flex-1" />
                <Button onClick={handleAddPlaylist} disabled={addingPlaylist}>
                  {addingPlaylist ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4 mr-1" />} Add
                </Button>
              </div>
            </Card>

            {playlists.length === 0 ? (
              <Card variant="elevated" className="p-12 text-center">
                <ListVideo className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-semibold text-foreground">No playlists added</h3>
                <p className="text-muted-foreground mt-1">Add YouTube playlists to import religion videos</p>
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

          {/* ========== KEYWORDS TAB ========== */}
          <TabsContent value="keywords" className="space-y-4">
            <Card variant="elevated" className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-foreground">Search Keywords</h3>
                  <p className="text-sm text-muted-foreground">Add keywords to discover Islamic videos on YouTube</p>
                </div>
                <Button onClick={handleSearchKeywords} disabled={syncing}>
                  {syncing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-2" />}
                  Sync All
                </Button>
              </div>
              <div className="flex gap-3">
                <Input placeholder="Enter keyword (e.g. Quran Soninke)" value={newKeyword} onChange={e => setNewKeyword(e.target.value)} className="flex-1" />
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
              {keywords.length === 0 && (
                <Card variant="elevated" className="col-span-full p-12 text-center">
                  <Tag className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="font-semibold text-foreground">No keywords added</h3>
                  <p className="text-muted-foreground mt-1">Add keywords like "Quran Soninke" or "Islamic lessons"</p>
                </Card>
              )}
            </div>
          </TabsContent>

          {/* ========== AUDIO UPLOAD TAB ========== */}
          <TabsContent value="audio" className="space-y-4">
            <Card variant="elevated" className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-3 rounded-full bg-emerald-500/10">
                  <Upload className="w-6 h-6 text-emerald-500" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">Upload Audio Content</h3>
                  <p className="text-sm text-muted-foreground">Upload Quran recitations, nasheeds, Islamic lectures and more</p>
                </div>
              </div>

              <div className="space-y-4 max-w-lg">
                <div>
                  <label className="text-sm font-medium text-foreground">Title *</label>
                  <Input value={audioForm.title} onChange={e => setAudioForm({ ...audioForm, title: e.target.value })} placeholder="Enter audio title" className="mt-1" />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Description</label>
                  <textarea
                    value={audioForm.description}
                    onChange={e => setAudioForm({ ...audioForm, description: e.target.value })}
                    placeholder="Enter description"
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground resize-none"
                    rows={3}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Type *</label>
                  <select
                    value={audioForm.sub_category}
                    onChange={e => setAudioForm({ ...audioForm, sub_category: e.target.value })}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                  >
                    {subCategories.map(cat => (
                      <option key={cat.value} value={cat.value}>{cat.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Audio File *</label>
                  <input
                    ref={audioFileRef}
                    type="file"
                    accept="audio/*"
                    className="mt-1 w-full text-sm text-foreground file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
                  />
                  <p className="text-xs text-muted-foreground mt-1">Supports MP3, WAV, M4A, OGG, etc.</p>
                </div>
                <Button onClick={handleAudioUpload} disabled={uploading} className="w-full">
                  {uploading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Upload className="w-4 h-4 mr-2" />}
                  {uploading ? 'Uploading...' : 'Upload Audio'}
                </Button>
              </div>
            </Card>
          </TabsContent>

          {/* ========== BANNERS TAB ========== */}
          <TabsContent value="banners" className="space-y-4">
            <ReligionBannerManager />
          </TabsContent>

          {/* ========== EVENTS TAB ========== */}
          <TabsContent value="events" className="space-y-4">
            <IslamicEventsManager />
          </TabsContent>
        </Tabs>

        {/* Upload/Edit Modal */}
        {(showUploadModal || editingVideo) && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <Card variant="elevated" className="w-full max-w-lg p-6">
              <h2 className="text-xl font-bold text-foreground mb-4">
                {editingVideo ? 'Edit Content' : 'Add New Content'}
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground">Title *</label>
                  <Input value={uploadForm.title} onChange={e => setUploadForm({ ...uploadForm, title: e.target.value })} placeholder="Enter title" className="mt-1" />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Description</label>
                  <textarea value={uploadForm.description} onChange={e => setUploadForm({ ...uploadForm, description: e.target.value })} placeholder="Enter description" className="mt-1 w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground resize-none" rows={3} />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Type *</label>
                  <select value={uploadForm.sub_category} onChange={e => setUploadForm({ ...uploadForm, sub_category: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground">
                    {subCategories.map(cat => <option key={cat.value} value={cat.value}>{cat.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Video/Audio URL</label>
                  <Input value={uploadForm.video_url} onChange={e => setUploadForm({ ...uploadForm, video_url: e.target.value })} placeholder="https://youtube.com/watch?v=..." className="mt-1" />
                  {uploadForm.video_url && getYouTubeThumbnail(uploadForm.video_url) && !uploadForm.thumbnail_url && (
                    <p className="text-xs text-muted-foreground mt-1">✓ YouTube thumbnail will be used automatically</p>
                  )}
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Thumbnail URL (optional)</label>
                  <Input value={uploadForm.thumbnail_url} onChange={e => setUploadForm({ ...uploadForm, thumbnail_url: e.target.value })} placeholder="Leave empty for YouTube thumbnail" className="mt-1" />
                </div>
                {(uploadForm.thumbnail_url || getYouTubeThumbnail(uploadForm.video_url)) && (
                  <div>
                    <label className="text-sm font-medium text-foreground">Preview</label>
                    <div className="mt-1 aspect-video bg-muted rounded-lg overflow-hidden">
                      <img src={uploadForm.thumbnail_url || getYouTubeThumbnail(uploadForm.video_url) || ''} alt="Preview" className="w-full h-full object-cover" />
                    </div>
                  </div>
                )}
              </div>
              <div className="flex gap-3 mt-6">
                <Button variant="outline" className="flex-1" onClick={closeModal}>Cancel</Button>
                <Button className="flex-1" onClick={editingVideo ? handleUpdate : handleUpload}>
                  {editingVideo ? 'Save Changes' : 'Add Content'}
                </Button>
              </div>
            </Card>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default ReligionManagement;
