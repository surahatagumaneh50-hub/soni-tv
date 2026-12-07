import { useEffect, useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { Plus, Radio, Play, Square, Edit, Trash2, Users, Upload, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { notifyLiveStreamStarted } from '@/lib/notifications';

interface LiveStream {
  id: string;
  title: string;
  description: string | null;
  stream_url: string;
  thumbnail_url: string | null;
  logo_url: string | null;
  category: string | null;
  status: string;
  viewer_count: number;
  scheduled_at: string | null;
  created_at: string;
  owner_id: string | null;
  approval_status: string;
}

const LiveTVManagement = () => {
  const [streams, setStreams] = useState<LiveStream[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingStream, setEditingStream] = useState<LiveStream | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    stream_url: '',
    thumbnail_url: '',
    logo_url: '',
    category: 'Live TV',
  });

  useEffect(() => {
    fetchStreams();
  }, []);

  const fetchStreams = async () => {
    const { data, error } = await supabase
      .from('live_streams')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      toast.error('Failed to fetch streams');
    } else {
      setStreams(data || []);
    }
    setLoading(false);
  };

  const handleLogoUpload = async (file: File) => {
    if (!file) return;
    setUploadingLogo(true);
    try {
      const ext = file.name.split('.').pop();
      const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: upErr } = await supabase.storage.from('channel-logos').upload(path, file, {
        cacheControl: '3600',
        upsert: false,
      });
      if (upErr) throw upErr;
      const { data, error: signErr } = await supabase.storage
        .from('channel-logos')
        .createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
      if (signErr || !data?.signedUrl) throw signErr || new Error('Could not generate logo URL');
      setForm((f) => ({ ...f, logo_url: data.signedUrl }));
      toast.success('Logo uploaded');
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to upload logo');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSave = async () => {
    if (!form.title || !form.stream_url) {
      toast.error('Please fill in required fields');
      return;
    }

    if (editingStream) {
      const { error } = await supabase
        .from('live_streams')
        .update({
          title: form.title,
          description: form.description,
          stream_url: form.stream_url,
          thumbnail_url: form.thumbnail_url,
          logo_url: form.logo_url,
          category: form.category,
        })
        .eq('id', editingStream.id);

      if (error) {
        toast.error('Failed to update stream');
      } else {
        toast.success('Stream updated');
        closeModal();
        fetchStreams();
      }
    } else {
      const { error } = await supabase.from('live_streams').insert({
        title: form.title,
        description: form.description,
        stream_url: form.stream_url,
        thumbnail_url: form.thumbnail_url,
        logo_url: form.logo_url,
        category: form.category,
        status: 'offline',
      });

      if (error) {
        toast.error('Failed to add stream');
      } else {
        toast.success('Stream added');
        closeModal();
        fetchStreams();
      }
    }
  };

  const moderateStream = async (stream: LiveStream, approval: 'approved' | 'rejected') => {
    const { error } = await supabase.from('live_streams').update({
      approval_status: approval,
      ...(approval === 'rejected' ? { status: 'offline', ended_at: new Date().toISOString(), last_publish_at: null } : {}),
    }).eq('id', stream.id);
    if (error) toast.error(error.message);
    else {
      toast.success(approval === 'approved' ? 'Broadcast approved. The creator can now go live.' : 'Broadcast rejected and taken offline.');
      fetchStreams();
    }
  };

  const toggleStreamStatus = async (stream: LiveStream) => {
    const newStatus = stream.status === 'live' ? 'offline' : 'live';
    if (stream.owner_id && newStatus === 'live') {
      toast.error('The creator must connect their camera to start this broadcast.');
      return;
    }
    const { error } = await supabase
      .from('live_streams')
      .update({ 
        status: newStatus,
        started_at: newStatus === 'live' ? new Date().toISOString() : null,
        ended_at: newStatus === 'offline' ? new Date().toISOString() : null,
        last_publish_at: null,
        ...(stream.owner_id && newStatus === 'offline' ? { approval_status: 'rejected' } : {}),
      })
      .eq('id', stream.id);

    if (error) {
      toast.error('Failed to update stream');
    } else {
      toast.success(newStatus === 'live' ? 'Stream started' : 'Stream stopped');
      
      // Send notification when going live
      if (newStatus === 'live') {
        await notifyLiveStreamStarted(stream.title);
        toast.success('Notification sent to users!');
      }
      
      fetchStreams();
    }
  };

  const deleteStream = async (streamId: string) => {
    if (!confirm('Are you sure you want to delete this stream?')) return;

    const { error } = await supabase.from('live_streams').delete().eq('id', streamId);

    if (error) {
      toast.error('Failed to delete stream');
    } else {
      toast.success('Stream deleted');
      fetchStreams();
    }
  };

  const openEditModal = (stream: LiveStream) => {
    setEditingStream(stream);
    setForm({
      title: stream.title,
      description: stream.description || '',
      stream_url: stream.stream_url,
      thumbnail_url: stream.thumbnail_url || '',
      logo_url: stream.logo_url || '',
      category: stream.category || 'Live TV',
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingStream(null);
    setForm({ title: '', description: '', stream_url: '', thumbnail_url: '', logo_url: '', category: 'Live TV' });
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Live TV Management</h1>
            <p className="text-muted-foreground">Manage live streams and channels</p>
          </div>
          <Button onClick={() => setShowModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Add Stream
          </Button>
        </div>

        {/* Live Status */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card variant="elevated" className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-destructive/10 flex items-center justify-center">
                <Radio className="w-5 h-5 text-destructive" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">
                  {streams.filter(s => s.status === 'live').length}
                </p>
                <p className="text-sm text-muted-foreground">Live Now</p>
              </div>
            </div>
          </Card>
          <Card variant="elevated" className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                <Radio className="w-5 h-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">
                  {streams.filter(s => s.status === 'offline').length}
                </p>
                <p className="text-sm text-muted-foreground">Offline</p>
              </div>
            </div>
          </Card>
          <Card variant="elevated" className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Users className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">
                  {streams.reduce((sum, s) => sum + s.viewer_count, 0)}
                </p>
                <p className="text-sm text-muted-foreground">Total Viewers</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Streams Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {loading ? (
            Array(3).fill(0).map((_, i) => (
              <Card key={i} variant="elevated" className="p-4 animate-pulse">
                <div className="aspect-video bg-muted rounded-lg mb-3" />
                <div className="h-4 bg-muted rounded w-3/4 mb-2" />
                <div className="h-3 bg-muted rounded w-1/2" />
              </Card>
            ))
          ) : streams.length > 0 ? (
            streams.map((stream) => (
              <Card key={stream.id} variant="interactive" className="overflow-hidden">
                <div className="aspect-video bg-muted relative">
                  {stream.thumbnail_url ? (
                    <img 
                      src={stream.thumbnail_url} 
                      alt={stream.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Radio className="w-12 h-12 text-muted-foreground" />
                    </div>
                  )}
                  {stream.status === 'live' && (
                    <span className="absolute top-2 left-2 px-2 py-1 bg-destructive text-destructive-foreground text-xs font-bold rounded flex items-center gap-1">
                      <span className="w-2 h-2 bg-white rounded-full animate-pulse" />
                      LIVE
                    </span>
                  )}
                  <span className="absolute top-2 right-2 px-2 py-1 bg-background/80 text-foreground text-xs rounded flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    {stream.viewer_count}
                  </span>
                  {stream.logo_url && (
                    <img
                      src={stream.logo_url}
                      alt={`${stream.title} logo`}
                      className="absolute bottom-2 left-2 w-10 h-10 rounded-lg object-cover border-2 border-background shadow"
                    />
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-foreground line-clamp-1">{stream.title}</h3>
                  <div className="mt-1 flex items-center gap-2">
                    <p className="text-sm text-muted-foreground">{stream.owner_id ? 'Community live' : stream.category}</p>
                    {stream.owner_id && <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${stream.approval_status === 'approved' ? 'bg-primary/10 text-primary' : stream.approval_status === 'rejected' ? 'bg-destructive/10 text-destructive' : 'bg-muted text-muted-foreground'}`}>{stream.approval_status}</span>}
                  </div>
                  {stream.owner_id && stream.approval_status === 'pending' && <div className="mt-3 flex gap-2"><Button size="sm" onClick={() => moderateStream(stream, 'approved')}>Approve</Button><Button size="sm" variant="outline" onClick={() => moderateStream(stream, 'rejected')}>Reject</Button></div>}
                  <div className="flex items-center gap-2 mt-4">
                    {(!stream.owner_id || stream.status === 'live') && <Button 
                      size="sm"
                      variant={stream.status === 'live' ? 'destructive' : 'default'}
                      onClick={() => toggleStreamStatus(stream)}
                    >
                      {stream.status === 'live' ? (
                        <>
                          <Square className="w-4 h-4 mr-1" />
                          Stop
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4 mr-1" />
                          Start
                        </>
                      )}
                    </Button>}
                    <Button size="sm" variant="ghost" onClick={() => openEditModal(stream)}>
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button 
                      size="sm" 
                      variant="ghost" 
                      className="text-destructive"
                      onClick={() => deleteStream(stream.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))
          ) : (
            <Card variant="elevated" className="col-span-full p-12 text-center">
              <Radio className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold text-foreground">No streams configured</h3>
              <p className="text-muted-foreground mt-1">Add your first live stream</p>
              <Button className="mt-4" onClick={() => setShowModal(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Add Stream
              </Button>
            </Card>
          )}
        </div>

        {/* Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <Card variant="elevated" className="w-full max-w-lg p-6">
              <h2 className="text-xl font-bold text-foreground mb-4">
                {editingStream ? 'Edit Stream' : 'Add New Stream'}
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground">Title *</label>
                  <Input
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Channel name"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Description</label>
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Channel description"
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground resize-none"
                    rows={2}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Stream URL *</label>
                  <Input
                    value={form.stream_url}
                    onChange={(e) => setForm({ ...form, stream_url: e.target.value })}
                    placeholder="rtmp:// or https://..."
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Thumbnail URL</label>
                  <Input
                    value={form.thumbnail_url}
                    onChange={(e) => setForm({ ...form, thumbnail_url: e.target.value })}
                    placeholder="https://..."
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Channel Logo</label>
                  <div className="mt-1 flex items-center gap-3">
                    {form.logo_url ? (
                      <img src={form.logo_url} alt="logo" className="w-14 h-14 rounded-lg object-cover border border-border" />
                    ) : (
                      <div className="w-14 h-14 rounded-lg bg-muted flex items-center justify-center">
                        <Radio className="w-6 h-6 text-muted-foreground" />
                      </div>
                    )}
                    <label className="flex-1">
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleLogoUpload(f);
                        }}
                      />
                      <div className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-dashed border-border bg-background text-foreground cursor-pointer hover:bg-muted transition">
                        {uploadingLogo ? (
                          <><Loader2 className="w-4 h-4 animate-spin" /> Uploading...</>
                        ) : (
                          <><Upload className="w-4 h-4" /> {form.logo_url ? 'Replace logo' : 'Upload logo'}</>
                        )}
                      </div>
                    </label>
                    {form.logo_url && (
                      <Button size="sm" variant="ghost" onClick={() => setForm({ ...form, logo_url: '' })}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                  >
                    <option value="Live TV">Live TV</option>
                    <option value="Events">Events</option>
                    <option value="Religious">Religious</option>
                    <option value="Educational">Educational</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <Button variant="outline" className="flex-1" onClick={closeModal}>
                  Cancel
                </Button>
                <Button className="flex-1" onClick={handleSave}>
                  {editingStream ? 'Save Changes' : 'Add Stream'}
                </Button>
              </div>
            </Card>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default LiveTVManagement;
