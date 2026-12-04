import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Play, Plus, Square, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { db, fetchLiveSettings, LiveSettings, logActivity, PlaylistItem, youTubeId } from "@/lib/soniLive";
import { sendPush } from "@/lib/webPush";
import { ImageField } from "./ImageField";

type Form = { id?: string; title: string; video_url: string; thumbnail_url: string; minutes: number; seconds: number; enabled: boolean };
const empty: Form = { title: "", video_url: "", thumbnail_url: "", minutes: 10, seconds: 0, enabled: true };

export const PlaylistAdmin = () => {
  const [items, setItems] = useState<PlaylistItem[]>([]);
  const [s, setS] = useState<LiveSettings | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const load = async () => {
    const { data } = await db.from("tv_playlist").select("*").order("sort_order").order("created_at");
    setItems(data ?? []); setS(await fetchLiveSettings());
  };
  useEffect(() => { load(); }, []);
  const running = s?.mode === "playlist" && s?.status === "live" && s?.enabled;

  const onUrl = (v: string) => {
    const id = youTubeId(v);
    setForm((f) => f && { ...f, video_url: v, thumbnail_url: f.thumbnail_url || (id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : "") });
  };

  const save = async () => {
    if (!form) return;
    const url = form.video_url.trim();
    if (form.title.trim().length < 2) return toast({ title: "Title is required", variant: "destructive" });
    if (!youTubeId(url) && !/^https?:\/\/\S+\.(m3u8|mp4)(\?|$)/i.test(url)) return toast({ title: "Use a YouTube link or an .mp4 / .m3u8 link", variant: "destructive" });
    const duration_seconds = Math.round(form.minutes * 60 + form.seconds);
    if (duration_seconds < 5) return toast({ title: "Enter the video length", variant: "destructive" });
    const row = { title: form.title.trim(), video_url: url, thumbnail_url: form.thumbnail_url.trim(), duration_seconds, enabled: form.enabled };
    const res = form.id ? await db.from("tv_playlist").update(row).eq("id", form.id)
      : await db.from("tv_playlist").insert({ ...row, sort_order: items.length });
    if (res.error) return toast({ title: "Could not save", description: res.error.message, variant: "destructive" });
    if (!form.id) await logActivity("Added Playlist Video", "tv_live", null, { title: row.title });
    setForm(null); load();
  };

  const move = async (i: number, d: number) => {
    const j = i + d; if (j < 0 || j >= items.length) return;
    const a = items[i], b = items[j];
    await Promise.all([db.from("tv_playlist").update({ sort_order: j }).eq("id", a.id), db.from("tv_playlist").update({ sort_order: i }).eq("id", b.id)]);
    load();
  };
  const remove = async (p: PlaylistItem) => { if (!confirm(`Remove "${p.title}"?`)) return; await db.from("tv_playlist").delete().eq("id", p.id); load(); };

  const start = async () => {
    if (!items.some((i) => i.enabled)) return toast({ title: "Add at least one video first", variant: "destructive" });
    const now = new Date().toISOString();
    const { error } = await db.from("tv_live_settings").update({ mode: "playlist", status: "live", enabled: true, playlist_started_at: now, updated_at: now }).eq("id", 1);
    if (error) return toast({ title: "Could not start", description: error.message, variant: "destructive" });
    await logActivity("Started Playlist Channel", "tv_live");
    sendPush("🔴 SONI TV is LIVE", s?.title || "Watch now", "/soni-live/watch", "live");
    toast({ title: "Channel is LIVE — videos play one after another" }); load();
  };
  const stop = async () => {
    await db.from("tv_live_settings").update({ status: "offline", updated_at: new Date().toISOString() }).eq("id", 1);
    await logActivity("Stopped Live", "tv_live"); toast({ title: "Channel stopped" }); load();
  };
  const total = items.filter((i) => i.enabled).reduce((t, i) => t + i.duration_seconds, 0);

  return (
    <div className="space-y-4 max-w-3xl">
      <p className="text-sm text-muted-foreground">Add videos (YouTube, .mp4 or .m3u8). When the channel is on, they play in order and start again at the end — every viewer sees the same video at the same time, like a TV channel.</p>
      <div className="flex flex-wrap items-center gap-2">
        {running ? <Button variant="destructive" onClick={stop}><Square className="w-4 h-4 mr-2" />STOP CHANNEL</Button>
          : <Button onClick={start}><Play className="w-4 h-4 mr-2" />START PLAYLIST CHANNEL</Button>}
        <Button variant="outline" onClick={() => setForm({ ...empty })}><Plus className="w-4 h-4 mr-2" />Add video</Button>
        <span className="text-sm text-muted-foreground">{running ? "🔴 Live now" : "Off"} · loop length {Math.floor(total / 60)} min</span>
      </div>
      <div className="rounded-xl border border-border divide-y divide-border">
        {items.map((p, i) => (
          <div key={p.id} className="flex items-center gap-3 p-3">
            <div className="w-20 aspect-video rounded bg-muted overflow-hidden shrink-0">{p.thumbnail_url && <img src={p.thumbnail_url} alt="" className="w-full h-full object-cover" />}</div>
            <div className="flex-1 min-w-0">
              <p className={`font-medium truncate ${p.enabled ? "text-foreground" : "text-muted-foreground line-through"}`}>{i + 1}. {p.title}</p>
              <p className="text-xs text-muted-foreground">{Math.floor(p.duration_seconds / 60)}:{String(p.duration_seconds % 60).padStart(2, "0")} · {youTubeId(p.video_url) ? "YouTube" : "Video file"}</p>
            </div>
            <Button size="icon" variant="ghost" onClick={() => move(i, -1)}><ArrowUp className="w-4 h-4" /></Button>
            <Button size="icon" variant="ghost" onClick={() => move(i, 1)}><ArrowDown className="w-4 h-4" /></Button>
            <Button size="icon" variant="ghost" onClick={() => setForm({ id: p.id, title: p.title, video_url: p.video_url, thumbnail_url: p.thumbnail_url, minutes: Math.floor(p.duration_seconds / 60), seconds: p.duration_seconds % 60, enabled: p.enabled })}><Pencil className="w-4 h-4" /></Button>
            <Button size="icon" variant="ghost" onClick={() => remove(p)}><Trash2 className="w-4 h-4 text-destructive" /></Button>
          </div>
        ))}
        {!items.length && <p className="p-4 text-sm text-muted-foreground">No videos yet.</p>}
      </div>
      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{form?.id ? "Edit video" : "Add video"}</DialogTitle></DialogHeader>
          {form && (
            <div className="grid gap-3">
              <Input placeholder="Title" maxLength={150} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              <Input placeholder="YouTube link or .mp4 / .m3u8 link" value={form.video_url} onChange={(e) => onUrl(e.target.value)} />
              <ImageField placeholder="Thumbnail URL" value={form.thumbnail_url} onChange={(v) => setForm({ ...form, thumbnail_url: v })} />
              <div className="grid grid-cols-2 gap-2">
                <label className="text-sm">Length – minutes<Input type="number" min={0} value={form.minutes} onChange={(e) => setForm({ ...form, minutes: Number(e.target.value) })} /></label>
                <label className="text-sm">seconds<Input type="number" min={0} max={59} value={form.seconds} onChange={(e) => setForm({ ...form, seconds: Number(e.target.value) })} /></label>
              </div>
              <p className="text-xs text-muted-foreground">The length keeps all viewers in sync. If a video ends early, it moves to the next one.</p>
              <label className="flex items-center gap-2 text-sm"><Switch checked={form.enabled} onCheckedChange={(v) => setForm({ ...form, enabled: v })} /> Include in channel</label>
              <Button onClick={save}>Save</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
