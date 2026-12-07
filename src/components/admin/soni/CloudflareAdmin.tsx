import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { db, fetchAdminLiveSettings, logActivity, validateStreamUrl } from "@/lib/soniLive";

export const CloudflareAdmin = () => {
  const [f, setF] = useState({ cf_account_id: "", cf_live_input_id: "", cf_playback_url: "" });
  const [status, setStatus] = useState<string | null>(null);
  useEffect(() => { fetchAdminLiveSettings().then((s) => s && setF({ cf_account_id: s.cf_account_id, cf_live_input_id: s.cf_live_input_id, cf_playback_url: s.cf_playback_url })); }, []);

  const save = async () => {
    if (f.cf_playback_url && validateStreamUrl(f.cf_playback_url)) return toast({ title: validateStreamUrl(f.cf_playback_url)!, variant: "destructive" });
    if (![f.cf_account_id, f.cf_live_input_id].every((v) => /^[a-zA-Z0-9]*$/.test(v.trim()))) return toast({ title: "IDs may only contain letters and numbers", variant: "destructive" });
    const { error } = await db.from("tv_live_settings").update({ cf_account_id: f.cf_account_id.trim(), cf_live_input_id: f.cf_live_input_id.trim(), cf_playback_url: f.cf_playback_url.trim() }).eq("id", 1);
    if (error) return toast({ title: "Could not save", description: error.message, variant: "destructive" });
    await logActivity("Changed Live URL", "cloudflare", null, { playback: f.cf_playback_url.trim() });
    toast({ title: "Cloudflare settings saved" });
  };

  const check = async () => {
    setStatus("Checking…");
    const { data, error } = await supabase.functions.invoke("soni-live-api", { body: { action: "cloudflare_status" } });
    if (error) return setStatus("Could not reach the server.");
    setStatus(data.configured ? `Cloudflare reports: ${data.state ?? "unknown"}` : data.message);
  };

  return (
    <div className="space-y-4 max-w-2xl">
      <p className="text-sm text-muted-foreground">In Cloudflare: Stream → Live Inputs → create an input. Send your broadcast from OBS/vMix using the RTMPS or SRT details shown there (keep the stream key private — never paste it here). Then copy the HLS playback URL below.</p>
      <label className="text-sm font-medium">Cloudflare Account ID<Input value={f.cf_account_id} onChange={(e) => setF({ ...f, cf_account_id: e.target.value })} /></label>
      <label className="text-sm font-medium">Cloudflare Live Input ID<Input value={f.cf_live_input_id} onChange={(e) => setF({ ...f, cf_live_input_id: e.target.value })} /></label>
      <label className="text-sm font-medium">Playback URL (HLS)<Input placeholder="https://customer-xxxx.cloudflarestream.com/LIVE_INPUT_ID/manifest/video.m3u8" value={f.cf_playback_url} onChange={(e) => setF({ ...f, cf_playback_url: e.target.value })} /></label>
      <p className="text-xs text-muted-foreground">When a Playback URL is set here, viewers watch it instead of the manual URL. Leave empty to use Manual Stream Mode.</p>
      <div className="flex gap-2"><Button onClick={save}>Save</Button><Button variant="outline" onClick={check}>Check Cloudflare status</Button></div>
      {status && <p className="text-sm text-foreground">{status}</p>}
    </div>
  );
};
