import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
import { z } from "npm:zod@3";

const Body = z.object({ title: z.string().min(1).max(120), body: z.string().max(500).default(""), url: z.string().max(300).default("/"), category: z.enum(["live","announcements"]).default("announcements") });
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const auth = req.headers.get("Authorization") ?? "";
    const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
    const { data: u } = await userClient.auth.getUser(auth.replace("Bearer ", ""));
    if (!u?.user) return json({ error: "Not signed in" }, 401);
    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: isAdmin } = await admin.rpc("is_admin", { _user_id: u.user.id });
    if (!isAdmin) return json({ error: "Admins only" }, 403);

    const parsed = Body.safeParse(await req.json());
    if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);

    webpush.setVapidDetails("mailto:sgenterpriseofficial1@gmail.com", Deno.env.get("VAPID_PUBLIC_KEY")!, Deno.env.get("VAPID_PRIVATE_KEY")!);
    const { data: subs } = await admin.from("push_subscriptions").select("id, endpoint, p256dh, auth, notify_live, notify_announcements, quiet_start, quiet_end, timezone");
    const { category, ...msg } = parsed.data;
    const payload = JSON.stringify(msg);
    const hourIn = (tz: string) => { try { return Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: tz }).format(new Date())); } catch { return new Date().getUTCHours(); } };
    const quiet = (s: { quiet_start: number | null; quiet_end: number | null; timezone: string }) => {
      if (s.quiet_start == null || s.quiet_end == null || s.quiet_start === s.quiet_end) return false;
      const h = hourIn(s.timezone);
      return s.quiet_start < s.quiet_end ? h >= s.quiet_start && h < s.quiet_end : h >= s.quiet_start || h < s.quiet_end;
    };
    const targets = (subs ?? []).filter((s) => (category === "live" ? s.notify_live : s.notify_announcements) && !quiet(s));
    let sent = 0; const dead: string[] = [];
    await Promise.all(targets.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 3600 });
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) dead.push(s.id); else console.error("push error", code, (e as Error).message);
      }
    }));
    if (dead.length) await admin.from("push_subscriptions").delete().in("id", dead);
    return json({ sent, removed: dead.length, total: subs?.length ?? 0, skipped: (subs?.length ?? 0) - targets.length });
  } catch (e) {
    console.error(e);
    return json({ error: (e as Error).message }, 500);
  }
});
