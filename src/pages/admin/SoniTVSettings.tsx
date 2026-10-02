import { useEffect, useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { supabase } from '@/integrations/supabase/client';
import { Radio, Save, ExternalLink, Tv } from 'lucide-react';
import { toast } from 'sonner';

interface SoniTVData {
  stream_url: string;
  title: string;
  description: string;
  is_live: boolean;
  thumbnail_url: string;
}

const defaultSoniTV: SoniTVData = {
  stream_url: '',
  title: 'Soni TV Live',
  description: '',
  is_live: false,
  thumbnail_url: '',
};

// Helper to extract YouTube video ID
const getYouTubeId = (url?: string | null): string | null => {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=|live\/)([^#&?]*).*/;
  const match = url.match(regExp);
  return match && match[2].length === 11 ? match[2] : null;
};

const SoniTVSettings = () => {
  const [soniTV, setSoniTV] = useState<SoniTVData>(defaultSoniTV);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchSoniTV();
  }, []);

  const fetchSoniTV = async () => {
    const { data } = await supabase
      .from('app_settings')
      .select('*')
      .eq('key', 'soni_tv')
      .single();

    if (data?.value) {
      setSoniTV({ ...defaultSoniTV, ...(data.value as unknown as Partial<SoniTVData>) });
    }
    setLoading(false);
  };

  const handleSave = async () => {
    setSaving(true);

    // Check if setting exists
    const { data: existing } = await supabase
      .from('app_settings')
      .select('id')
      .eq('key', 'soni_tv')
      .single();

    if (existing) {
      const { error } = await supabase
        .from('app_settings')
        .update({ value: JSON.parse(JSON.stringify(soniTV)) })
        .eq('key', 'soni_tv');

      if (error) {
        toast.error('Failed to save settings');
      } else {
        toast.success('Soni TV settings saved!');
      }
    } else {
      const { error } = await supabase
        .from('app_settings')
        .insert([{ key: 'soni_tv', value: JSON.parse(JSON.stringify(soniTV)) }]);

      if (error) {
        toast.error('Failed to save settings');
      } else {
        toast.success('Soni TV settings saved!');
      }
    }

    setSaving(false);
  };

  const toggleLive = async (isLive: boolean) => {
    const updated = { ...soniTV, is_live: isLive };
    setSoniTV(updated);

    const { data: existing } = await supabase
      .from('app_settings')
      .select('id')
      .eq('key', 'soni_tv')
      .single();

    if (existing) {
      await supabase
        .from('app_settings')
        .update({ value: JSON.parse(JSON.stringify(updated)) })
        .eq('key', 'soni_tv');
    } else {
      await supabase
        .from('app_settings')
        .insert([{ key: 'soni_tv', value: JSON.parse(JSON.stringify(updated)) }]);
    }

    toast.success(isLive ? 'Soni TV is now LIVE!' : 'Soni TV is now offline');
  };

  const youtubeId = getYouTubeId(soniTV.stream_url);
  const previewThumbnail = soniTV.thumbnail_url || 
    (youtubeId ? `https://img.youtube.com/vi/${youtubeId}/maxresdefault.jpg` : '');

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Tv className="w-6 h-6 text-primary" />
              Soni TV Settings
            </h1>
            <p className="text-muted-foreground">Manage the daily live stream URL</p>
          </div>
        </div>

        {/* Live Toggle Card */}
        <Card variant="elevated" className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                soniTV.is_live ? 'bg-destructive/10' : 'bg-muted'
              }`}>
                <Radio className={`w-6 h-6 ${soniTV.is_live ? 'text-destructive animate-pulse' : 'text-muted-foreground'}`} />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-foreground">Live Status</h3>
                <p className="text-sm text-muted-foreground">
                  {soniTV.is_live ? 'Soni TV is currently broadcasting' : 'Soni TV is offline'}
                </p>
              </div>
            </div>
            <Switch 
              checked={soniTV.is_live} 
              onCheckedChange={toggleLive}
              disabled={!soniTV.stream_url}
            />
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Settings Form */}
          <Card variant="elevated" className="p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4">Stream Settings</h3>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-foreground">Stream Title</label>
                <Input
                  value={soniTV.title}
                  onChange={(e) => setSoniTV({ ...soniTV, title: e.target.value })}
                  placeholder="Today's Live Stream"
                  className="mt-1"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Description</label>
                <textarea
                  value={soniTV.description}
                  onChange={(e) => setSoniTV({ ...soniTV, description: e.target.value })}
                  placeholder="What's streaming today..."
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground resize-none"
                  rows={2}
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">
                  YouTube Live URL or Video URL *
                </label>
                <Input
                  value={soniTV.stream_url}
                  onChange={(e) => setSoniTV({ ...soniTV, stream_url: e.target.value })}
                  placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                  className="mt-1"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Paste the YouTube live stream URL or any video URL
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Custom Thumbnail URL</label>
                <Input
                  value={soniTV.thumbnail_url}
                  onChange={(e) => setSoniTV({ ...soniTV, thumbnail_url: e.target.value })}
                  placeholder="https://... (optional - auto-generated for YouTube)"
                  className="mt-1"
                />
              </div>

              <Button onClick={handleSave} disabled={saving} className="w-full">
                <Save className="w-4 h-4 mr-2" />
                {saving ? 'Saving...' : 'Save Settings'}
              </Button>
            </div>
          </Card>

          {/* Preview */}
          <Card variant="elevated" className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-foreground">Preview</h3>
              {soniTV.stream_url && (
                <a 
                  href={soniTV.stream_url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-primary text-sm flex items-center gap-1 hover:underline"
                >
                  Open URL <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
            
            <div className="rounded-xl overflow-hidden bg-muted aspect-video relative">
              {previewThumbnail ? (
                <img 
                  src={previewThumbnail} 
                  alt="Preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Radio className="w-12 h-12 text-muted-foreground" />
                </div>
              )}
              
              {soniTV.is_live && (
                <span className="absolute top-2 left-2 px-2 py-1 bg-destructive text-destructive-foreground text-xs font-bold rounded animate-pulse flex items-center gap-1">
                  <span className="w-2 h-2 bg-white rounded-full" />
                  LIVE
                </span>
              )}
            </div>

            <div className="mt-4">
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2 py-0.5 bg-primary text-primary-foreground text-xs font-bold rounded">
                  SONI TV
                </span>
                {soniTV.is_live && (
                  <span className="text-xs text-destructive font-medium">● LIVE</span>
                )}
              </div>
              <h4 className="font-semibold text-foreground">{soniTV.title || 'Stream Title'}</h4>
              {soniTV.description && (
                <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{soniTV.description}</p>
              )}
            </div>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
};

export default SoniTVSettings;
