import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ImageField } from "./ImageField";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { db, logActivity, Program, PROGRAM_CATEGORIES, validateStreamUrl } from "@/lib/soniLive";

const empty = { title: "", description: "", thumbnail_url: "", video_url: "", duration_minutes: 30, category: "Other", language: "Soninke", status: "draft", is_featured: false };
type Form = typeof empty & { id?: string };

export const ProgramsAdmin = () => {
  const [items, setItems] = useState<Program[]>([]);
  const [form, setForm] = useState<Form | null>(null);
  const load = async () => { const { data } = await db.from("tv_programs").select("*").order("sort_order").order("created_at"); setItems(data ?? []); };
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form) return;
    if (form.title.trim().length < 2) return toast({ title: "Title is required", variant: "destructive" });
    if (form.video_url && validateStreamUrl(form.video_url)) return toast({ title: validateStreamUrl(form.video_url)!, variant: "destructive" });
    if (form.duration_minutes < 1 || form.duration_minutes > 1440) return toast({ title: "Duration must be 1–1440 minutes", variant: "destructive" });
    const { id, ...row } = form;
    const payload = { ...row, title: row.title.trim(), video_url: row.video_url.trim() };
    const res = id ? await db.from("tv_programs").update(payload).eq("id", id)
      : await db.from("tv_programs").insert({ ...payload, sort_order: items.length }).select("id").single();
    if (res.error) return toast({ title: "Could not save", description: res.error.message, variant: "destructive" });
    if (!id) await logActivity("Added Program", "tv_program", res.data?.id, { title: payload.title });
    setForm(null); load();
  };
  const remove = async (p: Program) => {
    if (!confirm(`Delete "${p.title}"? This also removes it from the schedule.`)) return;
    await db.from("tv_programs").delete().eq("id", p.id);
    await logActivity("Deleted Program", "tv_program", p.id, { title: p.title }); load();
  };
  const toggle = async (p: Program) => { await db.from("tv_programs").update({ status: p.status === "published" ? "draft" : "published" }).eq("id", p.id); load(); };
  const move = async (i: number, d: number) => {
    const j = i + d; if (j < 0 || j >= items.length) return;
    const a = items[i], b = items[j];
    await Promise.all([db.from("tv_programs").update({ sort_order: j }).eq("id", a.id), db.from("tv_programs").update({ sort_order: i }).eq("id", b.id)]);
    load();
  };

  return (
    <div>
      <Button onClick={() => setForm({ ...empty })}><Plus className="w-4 h-4 mr-2" />Add Program</Button>
      <div className="mt-4 rounded-xl border border-border divide-y divide-border">
        {items.map((p, i) => (
          <div key={p.id} className="flex items-center gap-3 p-3">
            <div className="w-20 aspect-video rounded bg-muted overflow-hidden shrink-0">{p.thumbnail_url && <img src={p.thumbnail_url} alt="" className="w-full h-full object-cover" />}</div>
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate text-foreground">{p.title}</p>
              <p className="text-xs text-muted-foreground">{p.category} · {p.duration_minutes} min · <span className={p.status === "published" ? "text-primary" : ""}>{p.status}</span>{p.is_featured && " · featured"}</p>
            </div>
            <Button size="icon" variant="ghost" onClick={() => move(i, -1)} aria-label="Move up"><ArrowUp className="w-4 h-4" /></Button>
            <Button size="icon" variant="ghost" onClick={() => move(i, 1)} aria-label="Move down"><ArrowDown className="w-4 h-4" /></Button>
            <Button size="icon" variant="ghost" onClick={() => toggle(p)} aria-label={p.status === "published" ? "Unpublish" : "Publish"}>{p.status === "published" ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</Button>
            <Button size="icon" variant="ghost" onClick={() => setForm({ ...empty, ...p })} aria-label="Edit"><Pencil className="w-4 h-4" /></Button>
            <Button size="icon" variant="ghost" onClick={() => remove(p)} aria-label="Delete"><Trash2 className="w-4 h-4 text-destructive" /></Button>
          </div>
        ))}
        {!items.length && <p className="p-4 text-sm text-muted-foreground">No programs yet.</p>}
      </div>
      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{form?.id ? "Edit Program" : "Add Program"}</DialogTitle></DialogHeader>
          {form && (
            <div className="grid gap-3">
              <Input placeholder="Title" maxLength={150} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              <Textarea placeholder="Description" maxLength={2000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              <ImageField placeholder="Thumbnail URL" value={form.thumbnail_url} onChange={(v) => setForm({ ...form, thumbnail_url: v })} />
              <Input placeholder="Video URL (.m3u8 or .mp4)" value={form.video_url} onChange={(e) => setForm({ ...form, video_url: e.target.value })} />
              <div className="grid grid-cols-2 gap-3">
                <label className="text-sm">Duration (min)<Input type="number" min={1} value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })} /></label>
                <label className="text-sm">Language<Input value={form.language} maxLength={40} onChange={(e) => setForm({ ...form, language: e.target.value })} /></label>
                <label className="text-sm">Category<select className="w-full h-10 rounded-md border border-input bg-background px-2" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{PROGRAM_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
                <label className="text-sm">Status<select className="w-full h-10 rounded-md border border-input bg-background px-2" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="draft">Draft</option><option value="published">Published</option></select></label>
              </div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} />Featured on home page</label>
              <Button onClick={save}>Save</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
