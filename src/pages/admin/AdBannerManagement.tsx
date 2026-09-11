import { useState, useEffect, useRef } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { ImageIcon, Upload, Trash2, Plus, GripVertical } from 'lucide-react';

const SCREEN_OPTIONS = [
  { value: 'all', label: 'All Screens' },
  { value: 'home', label: 'Home' },
  { value: 'music', label: 'Music' },
  { value: 'movies', label: 'Movies' },
  { value: 'religion', label: 'Religion' },
  { value: 'community', label: 'Community' },
  { value: 'education', label: 'Education' },
  { value: 'histories', label: 'Histories' },
] as const;

interface AdBannerItem {
  id: string;
  image_url: string;
  link_url: string;
  alt_text: string;
  is_active: boolean;
  sort_order: number;
  target_screens: string[];
}

const AdBannerManagement = () => {
  const [banners, setBanners] = useState<AdBannerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadTargetId, setUploadTargetId] = useState<string | null>(null);

  useEffect(() => {
    fetchBanners();
  }, []);

  const fetchBanners = async () => {
    const { data } = await supabase
      .from('ad_banners')
      .select('*')
      .order('sort_order', { ascending: true });

    if (data) {
      setBanners(data.map((b: any) => ({
        ...b,
        target_screens: Array.isArray(b.target_screens) ? b.target_screens : ['all'],
      })));
    }
    setLoading(false);
  };

  const addBanner = async () => {
    const { data, error } = await supabase
      .from('ad_banners')
      .insert([{ image_url: '', link_url: '', alt_text: '', is_active: false, sort_order: banners.length, target_screens: ['all'] }])
      .select()
      .single();

    if (error) { toast.error('Failed to add banner'); return; }
    if (data) {
      setBanners(prev => [...prev, { ...data, target_screens: Array.isArray((data as any).target_screens) ? (data as any).target_screens : ['all'] }]);
      toast.success('Banner added');
    }
  };

  const updateBanner = (id: string, updates: Partial<AdBannerItem>) => {
    setBanners(prev => prev.map(b => b.id === id ? { ...b, ...updates } : b));
  };

  const toggleScreen = (bannerId: string, screen: string) => {
    const banner = banners.find(b => b.id === bannerId);
    if (!banner) return;

    let newScreens = [...banner.target_screens];

    if (screen === 'all') {
      // Toggle all: if already has 'all', clear to empty; otherwise set to ['all']
      newScreens = newScreens.includes('all') ? [] : ['all'];
    } else {
      // Remove 'all' when selecting specific screens
      newScreens = newScreens.filter(s => s !== 'all');
      if (newScreens.includes(screen)) {
        newScreens = newScreens.filter(s => s !== screen);
      } else {
        newScreens.push(screen);
      }
      // If all specific screens selected, just use 'all'
      const specificScreens = SCREEN_OPTIONS.filter(s => s.value !== 'all').map(s => s.value);
      if (specificScreens.every(s => newScreens.includes(s))) {
        newScreens = ['all'];
      }
    }

    if (newScreens.length === 0) newScreens = ['all'];
    updateBanner(bannerId, { target_screens: newScreens });
  };

  const saveBanner = async (banner: AdBannerItem) => {
    const { error } = await supabase
      .from('ad_banners')
      .update({
        image_url: banner.image_url,
        link_url: banner.link_url,
        alt_text: banner.alt_text,
        is_active: banner.is_active,
        sort_order: banner.sort_order,
        target_screens: banner.target_screens,
        updated_at: new Date().toISOString(),
      })
      .eq('id', banner.id);

    if (error) toast.error('Failed to save');
    else toast.success('Banner saved');
  };

  const deleteBanner = async (id: string) => {
    const { error } = await supabase.from('ad_banners').delete().eq('id', id);
    if (error) { toast.error('Failed to delete'); return; }
    setBanners(prev => prev.filter(b => b.id !== id));
    toast.success('Banner deleted');
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !uploadTargetId) return;

    if (!file.type.startsWith('image/')) { toast.error('Please select an image file'); return; }
    if (file.size > 2 * 1024 * 1024) { toast.error('Image must be smaller than 2MB'); return; }

    setUploading(uploadTargetId);
    const fileName = `banner-${Date.now()}.${file.name.split('.').pop()}`;

    const { error: uploadError } = await supabase.storage
      .from('ad-banners')
      .upload(fileName, file, { upsert: true });

    if (uploadError) { toast.error('Failed to upload image'); setUploading(null); return; }

    const { data: urlData } = supabase.storage.from('ad-banners').getPublicUrl(fileName);
    updateBanner(uploadTargetId, { image_url: urlData.publicUrl });
    toast.success('Image uploaded');
    setUploading(null);
    setUploadTargetId(null);
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-3xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Ad Banners</h1>
            <p className="text-muted-foreground mt-1">Manage rotating advertisement banners.</p>
          </div>
          <Button onClick={addBanner} className="gap-2">
            <Plus className="w-4 h-4" />
            Add Banner
          </Button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleImageUpload}
        />

        {banners.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <ImageIcon className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No banners yet. Click "Add Banner" to create one.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {banners.map((banner, index) => (
              <Card key={banner.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <GripVertical className="w-4 h-4 text-muted-foreground" />
                      <CardTitle className="text-base">Banner #{index + 1}</CardTitle>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground">
                          {banner.is_active ? 'Active' : 'Inactive'}
                        </span>
                        <Switch
                          checked={banner.is_active}
                          onCheckedChange={(checked) => updateBanner(banner.id, { is_active: checked })}
                        />
                      </div>
                      <Button variant="destructive" size="icon" className="h-8 w-8" onClick={() => deleteBanner(banner.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Image */}
                  {banner.image_url ? (
                    <div className="space-y-2">
                      <div className="rounded-lg overflow-hidden border border-border bg-muted p-2">
                        <img src={banner.image_url} alt="Banner" className="w-full h-16 object-contain" />
                      </div>
                      <Button variant="outline" size="sm" onClick={() => {
                        setUploadTargetId(banner.id);
                        fileInputRef.current?.click();
                      }}>
                        <Upload className="w-4 h-4 mr-2" />
                        Replace
                      </Button>
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        setUploadTargetId(banner.id);
                        fileInputRef.current?.click();
                      }}
                      className="w-full border-2 border-dashed border-border rounded-lg p-6 flex flex-col items-center gap-2 hover:border-primary/50 hover:bg-muted/50 transition-colors"
                    >
                      <ImageIcon className="w-8 h-8 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">Click to upload image</p>
                    </button>
                  )}
                  {uploading === banner.id && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary" />
                      Uploading...
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Image URL</Label>
                      <Input
                        value={banner.image_url}
                        onChange={(e) => updateBanner(banner.id, { image_url: e.target.value })}
                        placeholder="https://..."
                        className="h-9 text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Destination URL</Label>
                      <Input
                        value={banner.link_url}
                        onChange={(e) => updateBanner(banner.id, { link_url: e.target.value })}
                        placeholder="https://..."
                        className="h-9 text-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">Alt Text</Label>
                    <Input
                      value={banner.alt_text}
                      onChange={(e) => updateBanner(banner.id, { alt_text: e.target.value })}
                      placeholder="Ad description"
                      className="h-9 text-sm"
                    />
                  </div>

                  {/* Target Screens */}
                  <div className="space-y-2">
                    <Label className="text-xs">Show on screens</Label>
                    <div className="flex flex-wrap gap-3">
                      {SCREEN_OPTIONS.map((opt) => (
                        <label key={opt.value} className="flex items-center gap-1.5 cursor-pointer">
                          <Checkbox
                            checked={
                              opt.value === 'all'
                                ? banner.target_screens.includes('all')
                                : banner.target_screens.includes('all') || banner.target_screens.includes(opt.value)
                            }
                            onCheckedChange={() => toggleScreen(banner.id, opt.value)}
                          />
                          <span className="text-sm text-foreground">{opt.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <Button size="sm" onClick={() => saveBanner(banner)} className="w-full">
                    Save Banner
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdBannerManagement;
