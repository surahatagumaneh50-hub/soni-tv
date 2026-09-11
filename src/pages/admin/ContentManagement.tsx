import { useEffect, useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { 
  Plus, Search, Filter, MoreVertical, 
  Edit, Trash2, Eye, Star, Film 
} from 'lucide-react';
import { toast } from 'sonner';
import { notifyVideoPublished } from '@/lib/notifications';

interface Video {
  id: string;
  title: string;
  description: string | null;
  category: string;
  status: string;
  is_featured: boolean;
  view_count: number;
  like_count: number;
  thumbnail_url: string | null;
  video_url: string | null;
  created_at: string;
}

// Helper function to extract YouTube video ID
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

// Get YouTube thumbnail from video URL
const getYouTubeThumbnail = (videoUrl: string): string | null => {
  const videoId = getYouTubeVideoId(videoUrl);
  if (videoId) {
    return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
  }
  return null;
};

// Get best available thumbnail
const getDisplayThumbnail = (video: Video): string | null => {
  if (video.thumbnail_url) return video.thumbnail_url;
  if (video.video_url) return getYouTubeThumbnail(video.video_url);
  return null;
};

const ContentManagement = () => {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [editingVideo, setEditingVideo] = useState<Video | null>(null);
  
  // Upload form state
  const [uploadForm, setUploadForm] = useState({
    title: '',
    description: '',
    category: 'Movies',
    video_url: '',
    thumbnail_url: '',
  });

  useEffect(() => {
    fetchVideos();
  }, [statusFilter]);

  const fetchVideos = async () => {
    setLoading(true);
    let query = supabase.from('videos').select('*').order('created_at', { ascending: false });
    
    if (statusFilter !== 'all') {
      query = query.eq('status', statusFilter);
    }

    const { data, error } = await query;
    
    if (error) {
      toast.error('Failed to fetch videos');
    } else {
      setVideos(data || []);
    }
    setLoading(false);
  };

  const handleUpload = async () => {
    if (!uploadForm.title || !uploadForm.category) {
      toast.error('Please fill in required fields');
      return;
    }

    const { error } = await supabase.from('videos').insert({
      title: uploadForm.title,
      description: uploadForm.description,
      category: uploadForm.category,
      video_url: uploadForm.video_url,
      thumbnail_url: uploadForm.thumbnail_url || null,
      status: 'draft',
    });

    if (error) {
      toast.error('Failed to upload video');
    } else {
      toast.success('Video uploaded successfully');
      setShowUploadModal(false);
      setUploadForm({ title: '', description: '', category: 'Movies', video_url: '', thumbnail_url: '' });
      fetchVideos();
    }
  };

  const handleEdit = (video: Video) => {
    setEditingVideo(video);
    setUploadForm({
      title: video.title,
      description: video.description || '',
      category: video.category,
      video_url: video.video_url || '',
      thumbnail_url: video.thumbnail_url || '',
    });
  };

  const handleUpdate = async () => {
    if (!editingVideo || !uploadForm.title || !uploadForm.category) {
      toast.error('Please fill in required fields');
      return;
    }

    const { error } = await supabase
      .from('videos')
      .update({
        title: uploadForm.title,
        description: uploadForm.description,
        category: uploadForm.category,
        video_url: uploadForm.video_url,
        thumbnail_url: uploadForm.thumbnail_url || null,
      })
      .eq('id', editingVideo.id);

    if (error) {
      toast.error('Failed to update video');
    } else {
      toast.success('Video updated successfully');
      setEditingVideo(null);
      setUploadForm({ title: '', description: '', category: 'Movies', video_url: '', thumbnail_url: '' });
      fetchVideos();
    }
  };

  const closeModal = () => {
    setShowUploadModal(false);
    setEditingVideo(null);
    setUploadForm({ title: '', description: '', category: 'Movies', video_url: '', thumbnail_url: '' });
  };

  const updateVideoStatus = async (videoId: string, status: string) => {
    // Get video details for notification
    const video = videos.find(v => v.id === videoId);
    
    const { error } = await supabase
      .from('videos')
      .update({ status, published_at: status === 'published' ? new Date().toISOString() : null })
      .eq('id', videoId);

    if (error) {
      toast.error('Failed to update video');
    } else {
      toast.success(`Video ${status}`);
      
      // Send notification when publishing
      if (status === 'published' && video) {
        await notifyVideoPublished(video.title, video.category);
        toast.success('Notification sent to users!');
      }
      
      fetchVideos();
    }
  };

  const toggleFeatured = async (videoId: string, isFeatured: boolean) => {
    const { error } = await supabase
      .from('videos')
      .update({ is_featured: !isFeatured })
      .eq('id', videoId);

    if (error) {
      toast.error('Failed to update video');
    } else {
      toast.success(isFeatured ? 'Removed from featured' : 'Added to featured');
      fetchVideos();
    }
  };

  const deleteVideo = async (videoId: string) => {
    if (!confirm('Are you sure you want to delete this video?')) return;

    const { error } = await supabase.from('videos').delete().eq('id', videoId);

    if (error) {
      toast.error('Failed to delete video');
    } else {
      toast.success('Video deleted');
      fetchVideos();
    }
  };

  const filteredVideos = videos.filter(video =>
    video.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const statusColors: Record<string, string> = {
    draft: 'bg-muted text-muted-foreground',
    pending: 'bg-amber-500/20 text-amber-500',
    published: 'bg-green-500/20 text-green-500',
    archived: 'bg-destructive/20 text-destructive',
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Content Management</h1>
            <p className="text-muted-foreground">Manage your video library</p>
          </div>
          <Button onClick={() => setShowUploadModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Upload Video
          </Button>
        </div>

        {/* Filters */}
        <Card variant="elevated" className="p-4">
          <div className="flex flex-wrap gap-4">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search videos..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex gap-2">
              {['all', 'draft', 'pending', 'published', 'archived'].map((status) => (
                <Button
                  key={status}
                  variant={statusFilter === status ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setStatusFilter(status)}
                  className="capitalize"
                >
                  {status}
                </Button>
              ))}
            </div>
          </div>
        </Card>

        {/* Videos Grid */}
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
            filteredVideos.map((video) => (
              <Card key={video.id} variant="interactive" className="overflow-hidden">
                <div className="aspect-video bg-muted relative">
                  {getDisplayThumbnail(video) ? (
                    <img 
                      src={getDisplayThumbnail(video)!} 
                      alt={video.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Film className="w-12 h-12 text-muted-foreground" />
                    </div>
                  )}
                  {video.is_featured && (
                    <span className="absolute top-2 left-2 px-2 py-1 bg-accent text-accent-foreground text-xs font-bold rounded">
                      FEATURED
                    </span>
                  )}
                  <span className={`absolute top-2 right-2 px-2 py-1 text-xs font-medium rounded capitalize ${statusColors[video.status]}`}>
                    {video.status}
                  </span>
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-foreground line-clamp-1">{video.title}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{video.category}</p>
                  <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Eye className="w-3 h-3" />
                      {video.view_count}
                    </span>
                    <span>{new Date(video.created_at).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-4">
                    {video.status === 'draft' && (
                      <Button size="sm" onClick={() => updateVideoStatus(video.id, 'published')}>
                        Publish
                      </Button>
                    )}
                    {video.status === 'published' && (
                      <Button size="sm" variant="outline" onClick={() => updateVideoStatus(video.id, 'archived')}>
                        Archive
                      </Button>
                    )}
                    <Button 
                      size="sm" 
                      variant="ghost"
                      onClick={() => handleEdit(video)}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button 
                      size="sm" 
                      variant="ghost"
                      onClick={() => toggleFeatured(video.id, video.is_featured)}
                    >
                      <Star className={`w-4 h-4 ${video.is_featured ? 'fill-accent text-accent' : ''}`} />
                    </Button>
                    <Button 
                      size="sm" 
                      variant="ghost" 
                      className="text-destructive"
                      onClick={() => deleteVideo(video.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))
          ) : (
            <Card variant="elevated" className="col-span-full p-12 text-center">
              <Film className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold text-foreground">No videos found</h3>
              <p className="text-muted-foreground mt-1">Upload your first video to get started</p>
              <Button className="mt-4" onClick={() => setShowUploadModal(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Upload Video
              </Button>
            </Card>
          )}
        </div>

        {/* Upload/Edit Modal */}
        {(showUploadModal || editingVideo) && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <Card variant="elevated" className="w-full max-w-lg p-6">
              <h2 className="text-xl font-bold text-foreground mb-4">
                {editingVideo ? 'Edit Video' : 'Upload New Video'}
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground">Title *</label>
                  <Input
                    value={uploadForm.title}
                    onChange={(e) => setUploadForm({ ...uploadForm, title: e.target.value })}
                    placeholder="Enter video title"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Description</label>
                  <textarea
                    value={uploadForm.description}
                    onChange={(e) => setUploadForm({ ...uploadForm, description: e.target.value })}
                    placeholder="Enter video description"
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground resize-none"
                    rows={3}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Category *</label>
                  <select
                    value={uploadForm.category}
                    onChange={(e) => setUploadForm({ ...uploadForm, category: e.target.value })}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                  >
                    <option value="Movies">Movies</option>
                    <option value="Live TV">Live TV</option>
                    <option value="Music">Music</option>
                    <option value="Culture">Culture</option>
                    <option value="Education">Education</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Video URL</label>
                  <Input
                    value={uploadForm.video_url}
                    onChange={(e) => setUploadForm({ ...uploadForm, video_url: e.target.value })}
                    placeholder="https://youtube.com/watch?v=..."
                    className="mt-1"
                  />
                  {uploadForm.video_url && getYouTubeThumbnail(uploadForm.video_url) && !uploadForm.thumbnail_url && (
                    <p className="text-xs text-muted-foreground mt-1">
                      ✓ YouTube thumbnail will be used automatically
                    </p>
                  )}
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Thumbnail URL (optional)</label>
                  <Input
                    value={uploadForm.thumbnail_url}
                    onChange={(e) => setUploadForm({ ...uploadForm, thumbnail_url: e.target.value })}
                    placeholder="Leave empty to use YouTube thumbnail"
                    className="mt-1"
                  />
                </div>
                {/* Thumbnail Preview */}
                {(uploadForm.thumbnail_url || getYouTubeThumbnail(uploadForm.video_url)) && (
                  <div>
                    <label className="text-sm font-medium text-foreground">Preview</label>
                    <div className="mt-1 aspect-video bg-muted rounded-lg overflow-hidden">
                      <img 
                        src={uploadForm.thumbnail_url || getYouTubeThumbnail(uploadForm.video_url) || ''} 
                        alt="Thumbnail preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                )}
              </div>
              <div className="flex gap-3 mt-6">
                <Button variant="outline" className="flex-1" onClick={closeModal}>
                  Cancel
                </Button>
                <Button className="flex-1" onClick={editingVideo ? handleUpdate : handleUpload}>
                  {editingVideo ? 'Save Changes' : 'Upload Video'}
                </Button>
              </div>
            </Card>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default ContentManagement;
