import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { ImageIcon, Upload, Trash2, Plus, GripVertical } from 'lucide-react';

interface BannerItem {
  id: string;
  image_url: string;
  link_url: string;
  alt_text: string;
  is_active: boolean;
  sort_order: number;
}

const ReligionBannerManager = () => {
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadTargetId, setUploadTargetId] = useState<string | null>(null);

  useEffect(() => {
    fetchBanners();
  }, []);

  const fetchBanners = async () => {
    const { data } = await supabase
      .from('religion_banners')
      .select('*')
      .order('sort_order', { ascending: true });
    if (data) setBanners(data);
    setLoading(false);
  };

  const addBanner = async () => {
    const { data, error } = await supabase
      .from('religion_banners')
      .insert([{ image_url: '', link_url: '', alt_text: '', is_active: true, sort_order: banners.length }])
      .select()
      .single();
    if (error) { toast.error('Failed to add banner'); return; }
    if (data) {
      setBanners(prev => [...prev, data as BannerItem]);
      toast.success('Banner added — upload an image to get started');
    }
  };

  const updateBanner = (id: string, updates: Partial<BannerItem>) => {
    setBanners(prev => prev.map(b => b.id === id ? { ...b, ...updates } : b));
  };

  const saveBanner = async (banner: BannerItem) => {
    const { error } = await supabase
      .from('religion_banners')
      .update({
        image_url: banner.image_url,
        link_url: banner.link_url,
        alt_text: banner.alt_text,
        is_active: banner.is_active,
        sort_order: banner.sort_order,
        updated_at: new Date().toISOString(),
      })
      .eq('id', banner.id);
    if (error) toast.error('Failed to save');
    else toast.success('Banner saved');
  };

  const deleteBanner = async (id: string) => {
    const { error } = await supabase.from('religion_banners').delete().eq('id', id);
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
    const fileName = `religion-banner-${Date.now()}.${file.name.split('.').pop()}`;
    const { error: uploadError } = await supabase.storage.from('religion-banners').upload(fileName, file, { upsert: true });
    if (uploadError) { toast.error('Failed to upload image'); setUploading(null); return; }

    const { data: urlData } = supabase.storage.from('religion-banners').getPublicUrl(fileName);
    const newUrl = urlData.publicUrl;
    updateBanner(uploadTargetId, { image_url: newUrl });
    
    // Auto-save to DB after upload
    const { error: saveError } = await supabase
      .from('religion_banners')
      .update({ image_url: newUrl, updated_at: new Date().toISOString() })
      .eq('id', uploadTargetId);
    if (saveError) toast.error('Image uploaded but failed to save');
    else toast.success('Image uploaded & saved');
    
    setUploading(null);
    setUploadTargetId(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">Manage slideshow banners for the Religion page hero section.</p>
        <Button onClick={addBanner} size="sm" className="gap-2">
          <Plus className="w-4 h-4" /> Add Banner
        </Button>
      </div>

      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />

      {banners.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <ImageIcon className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No banners yet. Click "Add Banner" to create one.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {banners.map((banner, index) => (
            <Card key={banner.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <GripVertical className="w-4 h-4 text-muted-foreground" />
                    <CardTitle className="text-sm">Slide #{index + 1}</CardTitle>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">{banner.is_active ? 'Active' : 'Inactive'}</span>
                      <Switch checked={banner.is_active} onCheckedChange={(checked) => updateBanner(banner.id, { is_active: checked })} />
                    </div>
                    <Button variant="destructive" size="icon" className="h-7 w-7" onClick={() => deleteBanner(banner.id)}>
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {banner.image_url ? (
                  <div className="space-y-2">
                    <div className="rounded-lg overflow-hidden border border-border bg-muted">
                      <img src={banner.image_url} alt={banner.alt_text || 'Banner'} className="w-full h-32 object-cover" />
                    </div>
                    <Button variant="outline" size="sm" onClick={() => { setUploadTargetId(banner.id); fileInputRef.current?.click(); }}>
                      <Upload className="w-4 h-4 mr-2" /> Replace
                    </Button>
                  </div>
                ) : (
                  <button
                    onClick={() => { setUploadTargetId(banner.id); fileInputRef.current?.click(); }}
                    className="w-full border-2 border-dashed border-border rounded-lg p-6 flex flex-col items-center gap-2 hover:border-primary/50 hover:bg-muted/50 transition-colors"
                  >
                    <ImageIcon className="w-8 h-8 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">Click to upload image</p>
                  </button>
                )}
                {uploading === banner.id && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary" /> Uploading...
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Image URL</Label>
                    <Input value={banner.image_url} onChange={(e) => updateBanner(banner.id, { image_url: e.target.value })} placeholder="https://..." className="h-8 text-sm" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Link URL (optional)</Label>
                    <Input value={banner.link_url} onChange={(e) => updateBanner(banner.id, { link_url: e.target.value })} placeholder="https://..." className="h-8 text-sm" />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs">Alt Text</Label>
                  <Input value={banner.alt_text} onChange={(e) => updateBanner(banner.id, { alt_text: e.target.value })} placeholder="Banner description" className="h-8 text-sm" />
                </div>

                <Button size="sm" onClick={() => saveBanner(banner)} className="w-full">Save</Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default ReligionBannerManager;
