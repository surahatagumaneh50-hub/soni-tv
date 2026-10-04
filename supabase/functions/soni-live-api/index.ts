import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

type Entry = { program_id: string; air_date: string; start_time: string; end_time: string; repeat: string };

function nowNext(entries: Entry[], titles: Map<string, string>) {
  const now = new Date();
  const list: { title: string; start: Date; end: Date }[] = [];
  for (let i = -1; i < 2; i++) {
    const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + i));
    const ds = day.toISOString().slice(0, 10);
    for (const e of entries) {
      const ad = new Date(e.air_date + "T00:00:00Z");
      const ok = e.repeat === "once" ? e.air_date === ds : e.repeat === "daily" ? day >= ad : day >= ad && day.getUTCDay() === ad.getUTCDay();
      if (!ok || !titles.has(e.program_id)) continue;
      const start = new Date(`${ds}T${e.start_time}Z`);
      let end = new Date(`${ds}T${e.end_time}Z`);
      if (end <= start) end = new Date(end.getTime() + 86400000);
      list.push({ title: titles.get(e.program_id)!, start, end });
    }
  }
  list.sort((a, b) => a.start.getTime() - b.start.getTime());
  const fmt = (a?: { title: string; start: Date; end: Date }) => a ? { title: a.title, start: a.start.toISOString(), end: a.end.toISOString() } : null;
  return { current: fmt(list.find((a) => a.start <= now && a.end > now)), next: fmt(list.find((a) => a.start > now)) };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    let action = "";
    if (req.method === "POST") { try { action = (await req.json())?.action ?? ""; } catch { /* empty */ } }

    if (action === "cloudflare_status") {
      // Admin only
      const token = req.headers.get("Authorization")?.replace("Bearer ", "");
      const { data: u } = await admin.auth.getUser(token ?? "");
      if (!u.user) return json({ error: "Unauthorized" }, 401);
      const { data: ok } = await admin.rpc("tv_can", { _uid: u.user.id, _area: "live" });
      if (!ok) return json({ error: "Forbidden" }, 403);
      const cfToken = Deno.env.get("CLOUDFLARE_STREAM_API_TOKEN");
      const { data: s } = await admin.from("tv_live_settings").select("cf_account_id, cf_live_input_id").eq("id", 1).single();
      if (!cfToken) return json({ configured: false, message: "Cloudflare API token is not configured on the server. Manual Stream Mode is active — paste the playback URL instead." });
      if (!s?.cf_account_id || !s?.cf_live_input_id) return json({ configured: false, message: "Enter the Account ID and Live Input ID first." });
      const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${s.cf_account_id}/stream/live_inputs/${s.cf_live_input_id}`, { headers: { Authorization: `Bearer ${cfToken}` } });
      const body = await r.json();
      if (!r.ok || !body.success) return json({ configured: true, state: `error: ${body.errors?.[0]?.message ?? r.status}` });
      return json({ configured: true, state: body.result?.status?.current?.state ?? "unknown" });
    }

    const [{ data: s }, { data: progs }, { data: sched }] = await Promise.all([
      admin.from("tv_live_settings").select("*").eq("id", 1).single(),
      admin.from("tv_programs").select("id,title").eq("status", "published"),
      admin.from("tv_schedule").select("*"),
    ]);
    const titles = new Map((progs ?? []).map((p: { id: string; title: string }) => [p.id, p.title]));
    const nn = nowNext((sched ?? []) as Entry[], titles);
    const isLive = !!s?.enabled && s?.status === "live";
    return json({
      status: s?.enabled ? s.status : "offline",
      isLive,
      title: s?.title ?? "",
      description: s?.description ?? "",
      streamUrl: isLive ? (s.cf_playback_url || s.stream_url) : null,
      thumbnailUrl: s?.thumbnail_url ?? "",
      currentProgram: nn.current,
      nextProgram: nn.next,
      updatedAt: s?.updated_at ?? null,
    });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
