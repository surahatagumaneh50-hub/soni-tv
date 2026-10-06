import { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ImageField } from "./ImageField";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { db, logActivity, TvAd } from "@/lib/soniLive";

const empty = { title: "", image_url: "", video_url: "", target_url: "", ad_type: "banner", position: "below_player", enabled: true, start_date: "", end_date: "" };
type Form = typeof empty & { id?: string };
const url = (s: string) => !s || /^https?:\/\/\S+$/.test(s);

export const AdsAdmin = () => {
  const [items, setItems] = useState<TvAd[]>([]);
  const [form, setForm] = useState<Form | null>(null);
  const load = async () => { const { data } = await db.from("tv_ads").select("*").order("created_at", { ascending: false }); setItems(data ?? []); };
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form) return;
    if (form.title.trim().length < 2) return toast({ title: "Title is required", variant: "destructive" });
    if (![form.image_url, form.video_url, form.target_url].every(url)) return toast({ title: "Links must start with https://", variant: "destructive" });
    if (form.ad_type === "video" && !form.video_url) return toast({ title: "Video ads need a video URL", variant: "destructive" });
    if (form.start_date && form.end_date && form.end_date < form.start_date) return toast({ title: "End date is before start date", variant: "destructive" });
    const { id, ...row } = form;
    const payload = { ...row, title: row.title.trim(), start_date: row.start_date || null, end_date: row.end_date || null };
    const res = id ? await db.from("tv_ads").update(payload).eq("id", id) : await db.from("tv_ads").insert(payload).select("id").single();
    if (res.error) return toast({ title: "Could not save", description: res.error.message, variant: "destructive" });
    if (!id) await logActivity("Added Advertisement", "tv_ad", res.data?.id, { title: payload.title });
    setForm(null); load();
  };
  const remove = async (a: TvAd) => {
    if (!confirm(`Delete ad "${a.title}"?`)) return;
    await db.from("tv_ads").delete().eq("id", a.id); await logActivity("Deleted Advertisement", "tv_ad", a.id, { title: a.title }); load();
  };
  const sel = "w-full h-10 rounded-md border border-input bg-background px-2";

  return (
    <div>
      <Button onClick={() => setForm({ ...empty })}><Plus className="w-4 h-4 mr-2" />Add Advertisement</Button>
      <div className="mt-4 rounded-xl border border-border divide-y divide-border">
        {items.map((a) => (
          <div key={a.id} className="flex items-center gap-3 p-3">
            <div className="flex-1 min-w-0"><p className="font-medium truncate text-foreground">{a.title}</p><p className="text-xs text-muted-foreground">{a.ad_type} · {a.position.replace("_", " ")}{a.start_date && ` · ${a.start_date}→${a.end_date ?? ""}`}</p></div>
            <Switch checked={a.enabled} onCheckedChange={async (v) => { await db.from("tv_ads").update({ enabled: v }).eq("id", a.id); load(); }} aria-label="Enabled" />
            <Button size="icon" variant="ghost" onClick={() => setForm({ ...empty, ...a, start_date: a.start_date ?? "", end_date: a.end_date ?? "" })}><Pencil className="w-4 h-4" /></Button>
            <Button size="icon" variant="ghost" onClick={() => remove(a)}><Trash2 className="w-4 h-4 text-destructive" /></Button>
          </div>
        ))}
        {!items.length && <p className="p-4 text-sm text-muted-foreground">No advertisements yet.</p>}
      </div>
      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{form?.id ? "Edit Advertisement" : "Add Advertisement"}</DialogTitle></DialogHeader>
          {form && (
            <div className="grid gap-3">
              <Input placeholder="Title" maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              <ImageField value={form.image_url} onChange={(v) => setForm({ ...form, image_url: v })} />
              <Input placeholder="Video URL (.mp4 / .m3u8)" value={form.video_url} onChange={(e) => setForm({ ...form, video_url: e.target.value })} />
              <Input placeholder="Target URL (where the ad links)" value={form.target_url} onChange={(e) => setForm({ ...form, target_url: e.target.value })} />
              <div className="grid grid-cols-2 gap-3">
                <label className="text-sm">Type<select className={sel} value={form.ad_type} onChange={(e) => setForm({ ...form, ad_type: e.target.value })}>{["banner", "image", "video", "fullscreen", "card"].map((t) => <option key={t} value={t}>{t}</option>)}</select></label>
                <label className="text-sm">Position<select className={sel} value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })}><option value="above_player">Above player</option><option value="below_player">Below player</option><option value="above_nav">Above navigation</option><option value="below_nav">Below navigation</option></select></label>
                <label className="text-sm">Start date<Input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} /></label>
                <label className="text-sm">End date<Input type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} /></label>
              </div>
              <label className="flex items-center gap-2 text-sm"><Switch checked={form.enabled} onCheckedChange={(v) => setForm({ ...form, enabled: v })} />Enabled</label>
              <p className="text-xs text-muted-foreground">Video ads also play between programs in TV Mode.</p>
              <Button onClick={save}>Save</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
