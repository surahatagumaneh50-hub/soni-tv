import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Pencil, Trash2, Check, X, Pin, Eye, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { useAuth } from '@/hooks/useAuth';

type ContentStatus = 'pending' | 'approved' | 'rejected' | 'expired';

const announcementTypes = [
  { value: 'wedding', label: 'Wedding 💒' },
  { value: 'naming_ceremony', label: 'Naming Ceremony 👶' },
  { value: 'funeral', label: 'Funeral 🕯️' },
  { value: 'fundraiser', label: 'Fundraiser 💰' },
  { value: 'community_meeting', label: 'Community Meeting 🤝' },
  { value: 'mosque_announcement', label: 'Mosque Announcement 🕌' },
  { value: 'other', label: 'Other 📢' }
];

const CommunityManagement = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('announcements');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    content: '',
    summary: '',
    announcement_type: 'other',
    category: '',
    location_id: '',
    event_date: '',
    expiry_date: '',
    venue: '',
    image_url: '',
    video_url: '',
    thumbnail_url: '',
    duration: '',
    is_pinned: false,
    is_sponsored: false,
    is_breaking: false,
    is_featured: false,
    status: 'approved' as ContentStatus
  });

  // Fetch locations
  const { data: locations } = useQuery({
    queryKey: ['locations'],
    queryFn: async () => {
      const { data, error } = await supabase.from('locations').select('*').order('country');
      if (error) throw error;
      return data;
    }
  });

  // Fetch data based on active tab
  const { data: items, isLoading } = useQuery({
    queryKey: ['admin_community', activeTab],
    queryFn: async () => {
      if (activeTab === 'announcements') {
        const { data, error } = await supabase.from('announcements').select(`*, locations (country, city)`).order('created_at', { ascending: false });
        if (error) throw error;
        return data;
      } else if (activeTab === 'news') {
        const { data, error } = await supabase.from('news_posts').select(`*, locations (country, city)`).order('created_at', { ascending: false });
        if (error) throw error;
        return data;
      } else if (activeTab === 'videos') {
        const { data, error } = await supabase.from('community_videos').select(`*, locations (country, city)`).order('created_at', { ascending: false });
        if (error) throw error;
        return data;
      } else {
        const { data, error } = await supabase.from('community_events').select(`*, locations (country, city)`).order('created_at', { ascending: false });
        if (error) throw error;
        return data;
      }
    }
  });

  // Fetch pending reports
  const { data: reports } = useQuery({
    queryKey: ['content_reports'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('content_reports')
        .select('*')
        .eq('status', 'pending')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    }
  });

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      content: '',
      summary: '',
      announcement_type: 'other',
      category: '',
      location_id: '',
      event_date: '',
      expiry_date: '',
      venue: '',
      image_url: '',
      video_url: '',
      thumbnail_url: '',
      duration: '',
      is_pinned: false,
      is_sponsored: false,
      is_breaking: false,
      is_featured: false,
      status: 'approved'
    });
    setEditingItem(null);
  };

  const handleEdit = (item: any) => {
    setEditingItem(item);
    setFormData({
      title: item.title || '',
      description: item.description || '',
      content: item.content || '',
      summary: item.summary || '',
      announcement_type: item.announcement_type || 'other',
      category: item.category || '',
      location_id: item.location_id || '',
      event_date: item.event_date ? item.event_date.split('T')[0] : '',
      expiry_date: item.expiry_date ? item.expiry_date.split('T')[0] : '',
      venue: item.venue || '',
      image_url: item.image_url || '',
      video_url: item.video_url || '',
      thumbnail_url: item.thumbnail_url || '',
      duration: item.duration || '',
      is_pinned: item.is_pinned || false,
      is_sponsored: item.is_sponsored || false,
      is_breaking: item.is_breaking || false,
      is_featured: item.is_featured || false,
      status: item.status || 'approved'
    });
    setDialogOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const basePayload: any = {
        title: formData.title,
        status: formData.status,
        location_id: formData.location_id || null
      };

      if (activeTab === 'announcements') {
        const payload = {
          ...basePayload,
          description: formData.description,
          announcement_type: formData.announcement_type,
          event_date: formData.event_date || null,
          expiry_date: formData.expiry_date || null,
          image_url: formData.image_url || null,
          is_pinned: formData.is_pinned,
          is_sponsored: formData.is_sponsored,
          submitted_by: editingItem ? undefined : user?.id,
          approved_by: user?.id
        };
        if (editingItem) {
          const { error } = await supabase.from('announcements').update(payload).eq('id', editingItem.id);
          if (error) throw error;
        } else {
          const { error } = await supabase.from('announcements').insert(payload);
          if (error) throw error;
        }
      } else if (activeTab === 'news') {
        const payload = {
          ...basePayload,
          content: formData.content,
          summary: formData.summary || null,
          category: formData.category || null,
          image_url: formData.image_url || null,
          video_url: formData.video_url || null,
          is_breaking: formData.is_breaking,
          is_featured: formData.is_featured,
          created_by: editingItem ? undefined : user?.id,
          approved_by: user?.id
        };
        if (editingItem) {
          const { error } = await supabase.from('news_posts').update(payload).eq('id', editingItem.id);
          if (error) throw error;
        } else {
          const { error } = await supabase.from('news_posts').insert(payload);
          if (error) throw error;
        }
      } else if (activeTab === 'videos') {
        const payload = {
          ...basePayload,
          description: formData.description || null,
          video_url: formData.video_url,
          thumbnail_url: formData.thumbnail_url || null,
          duration: formData.duration || null,
          category: formData.category || null,
          is_featured: formData.is_featured,
          uploaded_by: editingItem ? undefined : user?.id,
          approved_by: user?.id
        };
        if (editingItem) {
          const { error } = await supabase.from('community_videos').update(payload).eq('id', editingItem.id);
          if (error) throw error;
        } else {
          const { error } = await supabase.from('community_videos').insert(payload);
          if (error) throw error;
        }
      } else {
        const payload = {
          ...basePayload,
          description: formData.description || null,
          event_date: formData.event_date,
          venue: formData.venue || null,
          image_url: formData.image_url || null,
          created_by: editingItem ? undefined : user?.id,
          approved_by: user?.id
        };
        if (editingItem) {
          const { error } = await supabase.from('community_events').update(payload).eq('id', editingItem.id);
          if (error) throw error;
        } else {
          const { error } = await supabase.from('community_events').insert(payload);
          if (error) throw error;
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin_community'] });
      toast.success(editingItem ? 'Updated successfully' : 'Created successfully');
      setDialogOpen(false);
      resetForm();
    },
    onError: (error) => {
      toast.error('Failed to save: ' + (error as Error).message);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      if (activeTab === 'announcements') {
        const { error } = await supabase.from('announcements').delete().eq('id', id);
        if (error) throw error;
      } else if (activeTab === 'news') {
        const { error } = await supabase.from('news_posts').delete().eq('id', id);
        if (error) throw error;
      } else if (activeTab === 'videos') {
        const { error } = await supabase.from('community_videos').delete().eq('id', id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('community_events').delete().eq('id', id);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin_community'] });
      toast.success('Deleted successfully');
    }
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      if (activeTab === 'announcements') {
        const { error } = await supabase.from('announcements').update({ status: status as any, approved_by: user?.id }).eq('id', id);
        if (error) throw error;
      } else if (activeTab === 'news') {
        const { error } = await supabase.from('news_posts').update({ status: status as any, approved_by: user?.id }).eq('id', id);
        if (error) throw error;
      } else if (activeTab === 'videos') {
        const { error } = await supabase.from('community_videos').update({ status: status as any, approved_by: user?.id }).eq('id', id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('community_events').update({ status: status as any, approved_by: user?.id }).eq('id', id);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin_community'] });
      toast.success('Status updated');
    }
  });
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-green-500">Approved</Badge>;
      case 'pending':
        return <Badge variant="secondary">Pending</Badge>;
      case 'rejected':
        return <Badge variant="destructive">Rejected</Badge>;
      case 'expired':
        return <Badge variant="outline">Expired</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Community Management</h1>
            <p className="text-muted-foreground">Manage community announcements, news, videos and events</p>
          </div>
          {reports && reports.length > 0 && (
            <Badge variant="destructive" className="flex items-center gap-1">
              <AlertCircle className="w-4 h-4" />
              {reports.length} pending reports
            </Badge>
          )}
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="announcements">📢 Announcements</TabsTrigger>
            <TabsTrigger value="news">📰 News</TabsTrigger>
            <TabsTrigger value="videos">🎥 Videos</TabsTrigger>
            <TabsTrigger value="events">🗓️ Events</TabsTrigger>
          </TabsList>

          <div className="mt-4">
            <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="w-4 h-4 mr-2" />
                  Add {activeTab === 'announcements' ? 'Announcement' : activeTab === 'news' ? 'News' : activeTab === 'videos' ? 'Video' : 'Event'}
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>
                    {editingItem ? 'Edit' : 'Add'} {activeTab === 'announcements' ? 'Announcement' : activeTab === 'news' ? 'News' : activeTab === 'videos' ? 'Video' : 'Event'}
                  </DialogTitle>
                </DialogHeader>
                
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>Title *</Label>
                    <Input 
                      value={formData.title} 
                      onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                      placeholder="Enter title"
                    />
                  </div>

                  {activeTab === 'announcements' && (
                    <>
                      <div className="space-y-2">
                        <Label>Type *</Label>
                        <Select value={formData.announcement_type} onValueChange={(v) => setFormData(prev => ({ ...prev, announcement_type: v }))}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {announcementTypes.map((t) => (
                              <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Description *</Label>
                        <Textarea 
                          value={formData.description} 
                          onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                          rows={4}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Event Date</Label>
                          <Input 
                            type="date" 
                            value={formData.event_date} 
                            onChange={(e) => setFormData(prev => ({ ...prev, event_date: e.target.value }))}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Expiry Date</Label>
                          <Input 
                            type="date" 
                            value={formData.expiry_date} 
                            onChange={(e) => setFormData(prev => ({ ...prev, expiry_date: e.target.value }))}
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="flex items-center gap-2">
                          <Switch 
                            checked={formData.is_pinned} 
                            onCheckedChange={(v) => setFormData(prev => ({ ...prev, is_pinned: v }))}
                          />
                          <Label>Pinned</Label>
                        </div>
                        <div className="flex items-center gap-2">
                          <Switch 
                            checked={formData.is_sponsored} 
                            onCheckedChange={(v) => setFormData(prev => ({ ...prev, is_sponsored: v }))}
                          />
                          <Label>Sponsored</Label>
                        </div>
                      </div>
                    </>
                  )}

                  {activeTab === 'news' && (
                    <>
                      <div className="space-y-2">
                        <Label>Content *</Label>
                        <Textarea 
                          value={formData.content} 
                          onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                          rows={6}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Summary</Label>
                        <Textarea 
                          value={formData.summary} 
                          onChange={(e) => setFormData(prev => ({ ...prev, summary: e.target.value }))}
                          rows={2}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Category</Label>
                        <Input 
                          value={formData.category} 
                          onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                          placeholder="e.g., Local News, Diaspora, Education"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Video URL (optional)</Label>
                        <Input 
                          value={formData.video_url} 
                          onChange={(e) => setFormData(prev => ({ ...prev, video_url: e.target.value }))}
                          placeholder="https://..."
                        />
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="flex items-center gap-2">
                          <Switch 
                            checked={formData.is_breaking} 
                            onCheckedChange={(v) => setFormData(prev => ({ ...prev, is_breaking: v }))}
                          />
                          <Label>Breaking News</Label>
                        </div>
                        <div className="flex items-center gap-2">
                          <Switch 
                            checked={formData.is_featured} 
                            onCheckedChange={(v) => setFormData(prev => ({ ...prev, is_featured: v }))}
                          />
                          <Label>Featured</Label>
                        </div>
                      </div>
                    </>
                  )}

                  {activeTab === 'videos' && (
                    <>
                      <div className="space-y-2">
                        <Label>Video URL *</Label>
                        <Input 
                          value={formData.video_url} 
                          onChange={(e) => setFormData(prev => ({ ...prev, video_url: e.target.value }))}
                          placeholder="https://..."
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Description</Label>
                        <Textarea 
                          value={formData.description} 
                          onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                          rows={3}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Thumbnail URL</Label>
                          <Input 
                            value={formData.thumbnail_url} 
                            onChange={(e) => setFormData(prev => ({ ...prev, thumbnail_url: e.target.value }))}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Duration</Label>
                          <Input 
                            value={formData.duration} 
                            onChange={(e) => setFormData(prev => ({ ...prev, duration: e.target.value }))}
                            placeholder="e.g., 5:30"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>Category</Label>
                        <Input 
                          value={formData.category} 
                          onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                          placeholder="e.g., Cultural Events, Announcements"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch 
                          checked={formData.is_featured} 
                          onCheckedChange={(v) => setFormData(prev => ({ ...prev, is_featured: v }))}
                        />
                        <Label>Featured</Label>
                      </div>
                    </>
                  )}

                  {activeTab === 'events' && (
                    <>
                      <div className="space-y-2">
                        <Label>Event Date & Time *</Label>
                        <Input 
                          type="datetime-local" 
                          value={formData.event_date} 
                          onChange={(e) => setFormData(prev => ({ ...prev, event_date: e.target.value }))}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Description</Label>
                        <Textarea 
                          value={formData.description} 
                          onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                          rows={3}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Venue</Label>
                        <Input 
                          value={formData.venue} 
                          onChange={(e) => setFormData(prev => ({ ...prev, venue: e.target.value }))}
                          placeholder="Event location/venue"
                        />
                      </div>
                    </>
                  )}

                  {/* Common fields */}
                  <div className="space-y-2">
                    <Label>Location</Label>
                    <Select value={formData.location_id || "none"} onValueChange={(v) => setFormData(prev => ({ ...prev, location_id: v === "none" ? "" : v }))}>
                      <SelectTrigger><SelectValue placeholder="Select location" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No location</SelectItem>
                        {locations?.map((loc) => (
                          <SelectItem key={loc.id} value={loc.id}>
                            {loc.city ? `${loc.city}, ${loc.country}` : loc.country}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Image URL</Label>
                    <Input 
                      value={formData.image_url} 
                      onChange={(e) => setFormData(prev => ({ ...prev, image_url: e.target.value }))}
                      placeholder="https://..."
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Status</Label>
                    <Select value={formData.status} onValueChange={(v: ContentStatus) => setFormData(prev => ({ ...prev, status: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="approved">Approved</SelectItem>
                        <SelectItem value="rejected">Rejected</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex justify-end gap-3">
                  <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                  <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
                    {saveMutation.isPending ? 'Saving...' : 'Save'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <Card className="mt-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8">Loading...</TableCell>
                  </TableRow>
                ) : items?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No items found</TableCell>
                  </TableRow>
                ) : (
                  items?.map((item: any) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {item.is_pinned && <Pin className="w-4 h-4 text-primary" />}
                          <span className="font-medium">{item.title}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {item.locations ? (item.locations.city ? `${item.locations.city}, ${item.locations.country}` : item.locations.country) : '-'}
                      </TableCell>
                      <TableCell>{getStatusBadge(item.status)}</TableCell>
                      <TableCell>{format(new Date(item.created_at), 'MMM d, yyyy')}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          {item.status === 'pending' && (
                            <>
                              <Button size="icon" variant="ghost" onClick={() => updateStatusMutation.mutate({ id: item.id, status: 'approved' })}>
                                <Check className="w-4 h-4 text-green-500" />
                              </Button>
                              <Button size="icon" variant="ghost" onClick={() => updateStatusMutation.mutate({ id: item.id, status: 'rejected' })}>
                                <X className="w-4 h-4 text-red-500" />
                              </Button>
                            </>
                          )}
                          <Button size="icon" variant="ghost" onClick={() => handleEdit(item)}>
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button size="icon" variant="ghost" onClick={() => deleteMutation.mutate(item.id)}>
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Card>
        </Tabs>
      </div>
    </AdminLayout>
  );
};

export default CommunityManagement;
