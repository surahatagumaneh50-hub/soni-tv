import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2, Save, Eye, EyeOff } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { ImageField } from "@/components/admin/soni/ImageField";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

const db = supabase as any;
interface Slide { id: string; image_url: string; title: string; subtitle: string; button_label: string; link_url: string; sort_order: number; enabled: boolean }

export default function HeroSlidesAdmin() {
  const [slides, setSlides] = useState<Slide[]>([]);
  const load = async () => {
    const { data } = await db.from("home_hero_slides").select("*").order("sort_order");
    setSlides((data || []).map((d: any) => ({ ...d, title: d.title || "", subtitle: d.subtitle || "", button_label: d.button_label || "", link_url: d.link_url || "" })));
  };
  useEffect(() => { load(); }, []);

  const add = async () => {
    const { error } = await db.from("home_hero_slides").insert({ image_url: "", title: "New slide", sort_order: slides.length });
    if (error) return toast({ title: "Could not add", description: error.message, variant: "destructive" });
    load();
  };
  const upd = (id: string, patch: Partial<Slide>) => setSlides((s) => s.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const save = async (s: Slide) => {
    if (!s.image_url) return toast({ title: "Add an image first", variant: "destructive" });
    const { id, ...rest } = s;
    const { error } = await db.from("home_hero_slides").update(rest).eq("id", id);
    toast(error ? { title: "Save failed", description: error.message, variant: "destructive" } : { title: "Slide saved" });
  };
  const del = async (id: string) => { if (!confirm("Delete this slide?")) return; await db.from("home_hero_slides").delete().eq("id", id); load(); };
  const move = async (idx: number, dir: -1 | 1) => {
    const a = slides[idx], b = slides[idx + dir]; if (!b) return;
    await Promise.all([db.from("home_hero_slides").update({ sort_order: idx + dir }).eq("id", a.id), db.from("home_hero_slides").update({ sort_order: idx }).eq("id", b.id)]);
    load();
  };

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-3xl">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Home Hero Slides</h1>
            <p className="text-sm text-muted-foreground">Big pictures at the top of the home page. They change every few seconds.</p>
          </div>
          <Button onClick={add} className="gap-2"><Plus className="w-4 h-4" />Add slide</Button>
        </div>
        {slides.length === 0 && <Card className="p-8 text-center text-muted-foreground">No slides yet — the default picture is shown.</Card>}
        {slides.map((s, idx) => (
          <Card key={s.id} className="p-4 space-y-3">
            {s.image_url && <img src={s.image_url} alt="" className="w-full aspect-[21/9] object-cover rounded-xl" />}
            <ImageField value={s.image_url} onChange={(v) => upd(s.id, { image_url: v })} placeholder="Image URL or upload" />
            <div className="grid sm:grid-cols-2 gap-2">
              <Input placeholder="Title" value={s.title} onChange={(e) => upd(s.id, { title: e.target.value })} />
              <Input placeholder="Subtitle" value={s.subtitle} onChange={(e) => upd(s.id, { subtitle: e.target.value })} />
              <Input placeholder="Button text (e.g. Watch now)" value={s.button_label} onChange={(e) => upd(s.id, { button_label: e.target.value })} />
              <Input placeholder="Button link (/live or https://...)" value={s.link_url} onChange={(e) => upd(s.id, { link_url: e.target.value })} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => save(s)} className="gap-1"><Save className="w-4 h-4" />Save</Button>
              <Button size="sm" variant="outline" onClick={() => { upd(s.id, { enabled: !s.enabled }); save({ ...s, enabled: !s.enabled }); }} className="gap-1">
                {s.enabled ? <><Eye className="w-4 h-4" />Shown</> : <><EyeOff className="w-4 h-4" />Hidden</>}
              </Button>
              <Button size="sm" variant="outline" disabled={idx === 0} onClick={() => move(idx, -1)}><ArrowUp className="w-4 h-4" /></Button>
              <Button size="sm" variant="outline" disabled={idx === slides.length - 1} onClick={() => move(idx, 1)}><ArrowDown className="w-4 h-4" /></Button>
              <Button size="sm" variant="destructive" onClick={() => del(s.id)} className="ml-auto"><Trash2 className="w-4 h-4" /></Button>
            </div>
          </Card>
        ))}
      </div>
    </AdminLayout>
  );
}
