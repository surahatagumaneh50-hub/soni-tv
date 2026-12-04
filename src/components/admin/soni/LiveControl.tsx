import { useEffect, useState } from "react";
import { Play, Square, Save, FlaskConical, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import Hls from "hls.js";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ImageField } from "./ImageField";
import { sendPush } from "@/lib/webPush";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { db, fetchLiveSettings, isHls, LiveSettings, LiveStatus, logActivity, validateStreamUrl } from "@/lib/soniLive";
import { HlsPlayer } from "@/components/soni/HlsPlayer";

type Check = { label: string; ok: boolean | null; detail?: string };

export const testStream = async (url: string, onStep: (c: Check[]) => void): Promise<boolean> => {
  const checks: Check[] = [
    { label: "Stream URL valid", ok: null }, { label: "Player supported", ok: null }, { label: "Stream available", ok: null },
  ];
  const push = () => onStep([...checks]);
  const err = validateStreamUrl(url);
  checks[0] = { ...checks[0], ok: !err, detail: err ?? undefined }; push();
  if (err) return false;
  const v = document.createElement("video");
  const supported = isHls(url) ? (Hls.isSupported() || !!v.canPlayType("application/vnd.apple.mpegurl")) : !!v.canPlayType("video/mp4");
  checks[1] = { ...checks[1], ok: supported, detail: supported ? undefined : "This browser cannot play this format." }; push();
  if (!supported) return false;

  // Real playback probe: load the stream into a hidden player and wait for media data.
  const ok = await new Promise<string | null>((resolve) => {
    v.muted = true; v.playsInline = true;
    let hls: Hls | null = null;
    const done = (e: string | null) => { clearTimeout(t); hls?.destroy(); v.removeAttribute("src"); v.load(); resolve(e); };
    const t = setTimeout(() => done("No video data received within 15 seconds. The stream may be offline."), 15000);
    v.addEventListener("loadeddata", () => done(null), { once: true });
    v.addEventListener("error", () => done("The stream could not be loaded."), { once: true });
    if (isHls(url) && Hls.isSupported()) {
      hls = new Hls();
      hls.on(Hls.Events.ERROR, (_e, d) => {
        if (!d.fatal) return;
        const code = d.response?.code;
        done(code ? `Server responded with error ${code}.` : "Network error — the stream is offline, or the server blocks playback from other websites (CORS).");
      });
      hls.loadSource(url); hls.attachMedia(v);
    } else { v.src = url; v.load(); }
  });
  checks[2] = { ...checks[2], ok: !ok, detail: ok ?? undefined }; push();
  return !ok;
};

const STATUS_STYLE: Record<LiveStatus, string> = {
  offline: "bg-muted text-muted-foreground", starting: "bg-primary/20 text-primary",
  live: "bg-destructive text-destructive-foreground", error: "bg-destructive/20 text-destructive",
};

export const LiveControl = () => {
  const [s, setS] = useState<LiveSettings | null>(null);
  const [form, setForm] = useState({ title: "", description: "", stream_url: "", thumbnail_url: "" });
  const [busy, setBusy] = useState(false);
  const [checks, setChecks] = useState<Check[]>([]);
  const [preview, setPreview] = useState(false);

  const load = async () => {
    const d = await fetchLiveSettings(); setS(d);
    if (d) setForm({ title: d.title, description: d.description, stream_url: d.stream_url, thumbnail_url: d.thumbnail_url });
  };
  useEffect(() => { load(); }, []);

  const save = async (extra: Partial<LiveSettings> = {}) => {
    if (form.title.trim().length < 2 || form.title.length > 120) { toast({ title: "Title must be 2–120 characters", variant: "destructive" }); return false; }
    if (form.description.length > 1000) { toast({ title: "Description is too long", variant: "destructive" }); return false; }
    if (form.stream_url && validateStreamUrl(form.stream_url)) { toast({ title: validateStreamUrl(form.stream_url)!, variant: "destructive" }); return false; }
    if (form.thumbnail_url && !/^https?:\/\//.test(form.thumbnail_url)) { toast({ title: "Thumbnail must be a web address", variant: "destructive" }); return false; }
    const { data: u } = await db.auth.getUser();
    const { error } = await db.from("tv_live_settings").update({
      ...form, title: form.title.trim(), stream_url: form.stream_url.trim(), ...extra, updated_by: u.user?.id, updated_at: new Date().toISOString(),
    }).eq("id", 1);
    if (error) { toast({ title: "Could not save", description: error.message, variant: "destructive" }); return false; }
    if (s && s.stream_url !== form.stream_url.trim()) await logActivity("Changed Live URL", "tv_live", null, { url: form.stream_url.trim() });
    await load(); return true;
  };

  const start = async () => {
    setBusy(true);
    const url = form.stream_url.trim();
    if (!url) { toast({ title: "Enter a Live Video URL first", variant: "destructive" }); setBusy(false); return; }
    if (!(await save({ status: "starting", enabled: true, mode: "stream" }))) { setBusy(false); return; }
    const ok = await testStream(url, setChecks);
    await db.from("tv_live_settings").update({ status: ok ? "live" : "error", updated_at: new Date().toISOString() }).eq("id", 1);
    if (ok) { await logActivity("Started Live", "tv_live", null, { url }); toast({ title: "You are LIVE" }); sendPush("🔴 SONI TV is LIVE", form.title || "Watch now", "/soni-live/watch", "live"); }
    else toast({ title: "Stream could not be played — not set live", description: "Check the results below.", variant: "destructive" });
    await load(); setBusy(false);
  };

  const stop = async () => {
    setBusy(true);
    await db.from("tv_live_settings").update({ status: "offline", updated_at: new Date().toISOString() }).eq("id", 1);
    await logActivity("Stopped Live", "tv_live");
    setPreview(false); await load(); setBusy(false); toast({ title: "Live stopped" });
  };

  const runTest = async () => { setBusy(true); setPreview(false); const ok = await testStream(form.stream_url.trim(), setChecks); setPreview(ok); setBusy(false); };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <span className="text-sm text-muted-foreground">LIVE STATUS</span>
        <span className={`px-3 py-1 rounded-full text-sm font-bold uppercase ${STATUS_STYLE[s?.status ?? "offline"]}`}>{s?.status ?? "…"}</span>
      </div>
      <div className="grid gap-3 max-w-2xl">
        <label className="text-sm font-medium">Live Title<Input value={form.title} maxLength={120} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
        <label className="text-sm font-medium">Live Description<Textarea value={form.description} maxLength={1000} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
        <label className="text-sm font-medium">Live Video URL (.m3u8)<Input placeholder="https://customer-xxx.cloudflarestream.com/ID/manifest/video.m3u8" value={form.stream_url} onChange={(e) => setForm({ ...form, stream_url: e.target.value })} /></label>
        <label className="text-sm font-medium">Thumbnail URL<ImageField placeholder="https://…" value={form.thumbnail_url} onChange={(v) => setForm({ ...form, thumbnail_url: v })} /></label>
        {s?.cf_playback_url && <p className="text-xs text-muted-foreground">Note: a Cloudflare playback URL is set in the Cloudflare tab and takes priority for viewers.</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={start} disabled={busy}>{busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Play className="w-4 h-4 mr-2" />}START LIVE</Button>
        <Button variant="destructive" onClick={stop} disabled={busy}><Square className="w-4 h-4 mr-2" />STOP LIVE</Button>
        <Button variant="outline" onClick={async () => { if (await save()) toast({ title: "Settings saved" }); }} disabled={busy}><Save className="w-4 h-4 mr-2" />SAVE SETTINGS</Button>
        <Button variant="secondary" onClick={runTest} disabled={busy}><FlaskConical className="w-4 h-4 mr-2" />TEST STREAM</Button>
      </div>
      {checks.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-4 space-y-2 max-w-2xl">
          {checks.map((c) => (
            <div key={c.label} className="flex items-start gap-2 text-sm">
              {c.ok === null ? <Loader2 className="w-4 h-4 animate-spin text-muted-foreground mt-0.5" /> : c.ok ? <CheckCircle2 className="w-4 h-4 text-primary mt-0.5" /> : <XCircle className="w-4 h-4 text-destructive mt-0.5" />}
              <div><p className="text-foreground">{c.label}</p>{c.detail && <p className="text-xs text-destructive">{c.detail}</p>}</div>
            </div>
          ))}
        </div>
      )}
      {preview && <div className="max-w-2xl aspect-video rounded-xl overflow-hidden border border-border"><HlsPlayer src={form.stream_url.trim()} live className="w-full h-full" /></div>}
    </div>
  );
};
