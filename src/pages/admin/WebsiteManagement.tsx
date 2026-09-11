import { useState, useEffect, useRef } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Globe, Upload, Trash2, Plus, ArrowUp, ArrowDown, Save } from 'lucide-react';

interface WebsiteItem {
  id: string;
  name: string;
  url: string;
  description: string | null;
  category: string;
  logo_url: string | null;
  is_active: boolean;
  is_featured: boolean;
  sort_order: number;
}

const WebsiteManagement = () => {
  const [sites, setSites] = useState<WebsiteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState<string | null>(null);
  const [uploadTargetId, setUploadTargetId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { fetchSites(); }, []);

  const fetchSites = async () => {
    const { data } = await supabase
      .from('websites')
      .select('*')
      .order('sort_order', { ascending: true });
    if (data) setSites(data as WebsiteItem[]);
    setLoading(false);
  };

  const addSite = async () => {
    const { data, error } = await supabase
      .from('websites')
      .insert([{ name: 'New website', url: 'https://', category: 'general', is_active: false, sort_order: sites.length }])
      .select()
      .single();
    if (error) { toast.error('Failed to add website'); return; }
    setSites(prev => [...prev, data as WebsiteItem]);
    toast.success('Website added');
  };

  const update = (id: string, updates: Partial<WebsiteItem>) => {
    setSites(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
  };

  const saveSite = async (site: WebsiteItem) => {
    const { error } = await supabase.from('websites').update({
      name: site.name,
      url: site.url,
      description: site.description,
      category: site.category,
      logo_url: site.logo_url,
      is_active: site.is_active,
      is_featured: site.is_featured,
      sort_order: site.sort_order,
      updated_at: new Date().toISOString(),
    }).eq('id', site.id);
    if (error) toast.error('Failed to save'); else toast.success('Saved');
  };

  const deleteSite = async (id: string) => {
    const { error } = await supabase.from('websites').delete().eq('id', id);
    if (error) { toast.error('Failed to delete'); return; }
    setSites(prev => prev.filter(s => s.id !== id));
    toast.success('Website deleted');
  };

  const move = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= sites.length) return;
    const next = [...sites];
    [next[index], next[target]] = [next[target], next[index]];
    const reordered = next.map((s, i) => ({ ...s, sort_order: i }));
    setSites(reordered);
    await Promise.all(reordered.map(s =>
      supabase.from('websites').update({ sort_order: s.sort_order }).eq('id', s.id)
    ));
    toast.success('Order updated');
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !uploadTargetId) return;
    if (!file.type.startsWith('image/')) { toast.error('Please select an image file'); return; }
    if (file.size > 2 * 1024 * 1024) { toast.error('Image must be smaller than 2MB'); return; }

    setUploading(uploadTargetId);
    const fileName = `website-${uploadTargetId}-${Date.now()}.${file.name.split('.').pop()}`;
    const { error: uploadError } = await supabase.storage
      .from('website-assets')
      .upload(fileName, file, { upsert: true });

    if (uploadError) { toast.error('Failed to upload logo'); setUploading(null); return; }

    const { data: signed } = await supabase.storage
      .from('website-assets')
      .createSignedUrl(fileName, 60 * 60 * 24 * 365 * 10);

    if (signed?.signedUrl) {
      update(uploadTargetId, { logo_url: signed.signedUrl });
      await supabase.from('websites').update({ logo_url: signed.signedUrl }).eq('id', uploadTargetId);
      toast.success('Logo uploaded');
    }
    setUploading(null);
    setUploadTargetId(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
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
            <h1 className="text-2xl font-bold text-foreground">Soninke Websites</h1>
            <p className="text-muted-foreground mt-1">Manage the website circles shown on the home page.</p>
          </div>
          <Button onClick={addSite} className="gap-2">
            <Plus className="w-4 h-4" /> Add Website
          </Button>
        </div>

        <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />

        {sites.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Globe className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No websites yet. Click "Add Website" to create one.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {sites.map((site, index) => (
              <Card key={site.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-base truncate">{site.name || `Website #${index + 1}`}</CardTitle>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => move(index, -1)}>
                        <ArrowUp className="w-4 h-4" />
                      </Button>
                      <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => move(index, 1)}>
                        <ArrowDown className="w-4 h-4" />
                      </Button>
                      <Switch checked={site.is_active} onCheckedChange={(c) => update(site.id, { is_active: c })} />
                      <Button variant="destructive" size="icon" className="h-8 w-8" onClick={() => deleteSite(site.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-full overflow-hidden bg-muted flex items-center justify-center shrink-0">
                      {site.logo_url
                        ? <img src={site.logo_url} alt={site.name} className="w-full h-full object-cover" />
                        : <Globe className="w-6 h-6 text-muted-foreground" />}
                    </div>
                    <Button
                      variant="outline"
                      className="gap-2"
                      disabled={uploading === site.id}
                      onClick={() => { setUploadTargetId(site.id); fileInputRef.current?.click(); }}
                    >
                      <Upload className="w-4 h-4" />
                      {uploading === site.id ? 'Uploading…' : 'Upload logo'}
                    </Button>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>Name</Label>
                      <Input value={site.name} onChange={(e) => update(site.id, { name: e.target.value })} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Category</Label>
                      <Input value={site.category} onChange={(e) => update(site.id, { category: e.target.value })} />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label>URL</Label>
                    <Input value={site.url} onChange={(e) => update(site.id, { url: e.target.value })} placeholder="https://example.com" />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Short description</Label>
                    <Textarea
                      rows={2}
                      value={site.description || ''}
                      onChange={(e) => update(site.id, { description: e.target.value })}
                    />
                  </div>

                  <Button onClick={() => saveSite(site)} className="gap-2">
                    <Save className="w-4 h-4" /> Save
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

export default WebsiteManagement;
