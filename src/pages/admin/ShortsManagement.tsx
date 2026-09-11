
import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, Eye, Star, Film, BarChart3 } from "lucide-react";
import { cn } from "@/lib/utils";

interface Short {
  id: string;
  title: string;
  description: string | null;
  video_url: string;
  thumbnail_url: string | null;
  category: string | null;
  creator_name: string | null;
  duration_seconds: number | null;
  is_featured: boolean | null;
  is_visible: boolean | null;
  is_kids_safe: boolean | null;
  view_count: number | null;
  like_count: number | null;
  share_count: number | null;
  created_at: string;
}

const CATEGORIES = ["general", "music", "education", "religion", "comedy", "culture", "news", "kids"];

export default function ShortsManagement() {
  const [shorts, setShorts] = useState<Short[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({
    title: "", description: "", video_url: "", thumbnail_url: "",
    category: "general", creator_name: "", duration_seconds: 30,
    is_visible: true, is_featured: false, is_kids_safe: false,
  });
  const { toast } = useToast();

  const fetchShorts = async () => {
    const { data } = await supabase
      .from("shorts")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) setShorts(data);
    setLoading(false);
  };

  useEffect(() => { fetchShorts(); }, []);

  const handleSubmit = async () => {
    if (!form.title || !form.video_url) {
      toast({ title: "Title and video URL are required", variant: "destructive" });
      return;
    }
    const { error } = await supabase.from("shorts").insert({
      title: form.title,
      description: form.description || null,
      video_url: form.video_url,
      thumbnail_url: form.thumbnail_url || null,
      category: form.category,
      creator_name: form.creator_name || null,
      duration_seconds: form.duration_seconds,
      is_visible: form.is_visible,
      is_featured: form.is_featured,
      is_kids_safe: form.is_kids_safe,
    });
    if (error) {
      toast({ title: "Error creating short", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Short created!" });
      setDialogOpen(false);
      setForm({ title: "", description: "", video_url: "", thumbnail_url: "", category: "general", creator_name: "", duration_seconds: 30, is_visible: true, is_featured: false, is_kids_safe: false });
      fetchShorts();
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("shorts").delete().eq("id", id);
    if (!error) {
      setShorts(prev => prev.filter(s => s.id !== id));
      toast({ title: "Short deleted" });
    }
  };

  const toggleFeatured = async (id: string, current: boolean) => {
    await supabase.from("shorts").update({ is_featured: !current }).eq("id", id);
    fetchShorts();
  };

  const toggleVisibility = async (id: string, current: boolean) => {
    await supabase.from("shorts").update({ is_visible: !current }).eq("id", id);
    fetchShorts();
  };

  const totalViews = shorts.reduce((sum, s) => sum + (s.view_count || 0), 0);
  const totalLikes = shorts.reduce((sum, s) => sum + (s.like_count || 0), 0);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Soninke Shorts</h1>
            <p className="text-muted-foreground">Manage short vertical videos</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="w-4 h-4 mr-2" />Upload Short</Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Upload New Short</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Title *</Label>
                  <Input value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="Short title" />
                </div>
                <div>
                  <Label>Video URL *</Label>
                  <Input value={form.video_url} onChange={e => setForm({...form, video_url: e.target.value})} placeholder="https://... or YouTube URL" />
                </div>
                <div>
                  <Label>Thumbnail URL</Label>
                  <Input value={form.thumbnail_url} onChange={e => setForm({...form, thumbnail_url: e.target.value})} placeholder="Optional thumbnail" />
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} placeholder="Optional description" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Category</Label>
                    <Select value={form.category} onValueChange={v => setForm({...form, category: v})}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Duration (sec)</Label>
                    <Input type="number" min={5} max={60} value={form.duration_seconds} onChange={e => setForm({...form, duration_seconds: Number(e.target.value)})} />
                  </div>
                </div>
                <div>
                  <Label>Creator Name</Label>
                  <Input value={form.creator_name} onChange={e => setForm({...form, creator_name: e.target.value})} placeholder="Optional" />
                </div>
                <div className="flex items-center justify-between">
                  <Label>Visible</Label>
                  <Switch checked={form.is_visible} onCheckedChange={v => setForm({...form, is_visible: v})} />
                </div>
                <div className="flex items-center justify-between">
                  <Label>Featured</Label>
                  <Switch checked={form.is_featured} onCheckedChange={v => setForm({...form, is_featured: v})} />
                </div>
                <div className="flex items-center justify-between">
                  <Label>Kids Safe</Label>
                  <Switch checked={form.is_kids_safe} onCheckedChange={v => setForm({...form, is_kids_safe: v})} />
                </div>
                <Button onClick={handleSubmit} className="w-full">Upload Short</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card><CardContent className="pt-4 text-center">
            <Film className="w-6 h-6 mx-auto text-primary mb-1" />
            <p className="text-2xl font-bold">{shorts.length}</p>
            <p className="text-xs text-muted-foreground">Total Shorts</p>
          </CardContent></Card>
          <Card><CardContent className="pt-4 text-center">
            <Eye className="w-6 h-6 mx-auto text-primary mb-1" />
            <p className="text-2xl font-bold">{totalViews}</p>
            <p className="text-xs text-muted-foreground">Total Views</p>
          </CardContent></Card>
          <Card><CardContent className="pt-4 text-center">
            <BarChart3 className="w-6 h-6 mx-auto text-primary mb-1" />
            <p className="text-2xl font-bold">{totalLikes}</p>
            <p className="text-xs text-muted-foreground">Total Likes</p>
          </CardContent></Card>
          <Card><CardContent className="pt-4 text-center">
            <Star className="w-6 h-6 mx-auto text-accent mb-1" />
            <p className="text-2xl font-bold">{shorts.filter(s => s.is_featured).length}</p>
            <p className="text-xs text-muted-foreground">Featured</p>
          </CardContent></Card>
        </div>

        {/* Shorts list */}
        <div className="space-y-3">
          {loading ? (
            <p className="text-muted-foreground text-center py-8">Loading...</p>
          ) : shorts.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">No shorts yet. Upload your first short!</p>
          ) : shorts.map(short => (
            <Card key={short.id}>
              <CardContent className="p-4 flex items-center gap-4">
                <div className="w-16 h-28 rounded-lg bg-muted flex-shrink-0 overflow-hidden">
                  {short.thumbnail_url ? (
                    <img src={short.thumbnail_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center"><Film className="w-6 h-6 text-muted-foreground" /></div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-foreground truncate">{short.title}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{short.creator_name || "Unknown"} · {short.duration_seconds}s</p>
                  <div className="flex gap-2 mt-2">
                    <Badge variant="outline" className="text-xs">{short.category}</Badge>
                    {short.is_featured && <Badge className="text-xs bg-accent text-accent-foreground">Featured</Badge>}
                    {!short.is_visible && <Badge variant="destructive" className="text-xs">Hidden</Badge>}
                    {short.is_kids_safe && <Badge className="text-xs bg-green-600">Kids Safe</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {short.view_count || 0} views · {short.like_count || 0} likes · {short.share_count || 0} shares
                  </p>
                </div>
                <div className="flex flex-col gap-1">
                  <Button size="sm" variant="ghost" onClick={() => toggleFeatured(short.id, !!short.is_featured)}>
                    <Star className={cn("w-4 h-4", short.is_featured && "fill-accent text-accent")} />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => toggleVisibility(short.id, !!short.is_visible)}>
                    <Eye className={cn("w-4 h-4", !short.is_visible && "text-destructive")} />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => handleDelete(short.id)}>
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
}
