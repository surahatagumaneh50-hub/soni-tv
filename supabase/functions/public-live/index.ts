import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...cors, "Content-Type": "application/json" },
});
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

type Stream = {
  id: string;
  owner_id: string;
  approval_status: string;
  cloudflare_live_input_id: string | null;
};

async function ownedStream(streamId: string, userId: string) {
  const { data, error } = await admin.from("live_streams").select("id,owner_id,approval_status,cloudflare_live_input_id").eq("id", streamId).single();
  if (error || !data || data.owner_id !== userId) return null;
  return data as Stream;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const token = req.headers.get("Authorization")?.replace("Bearer ", "");
    const { data: auth } = await admin.auth.getUser(token ?? "");
    if (!auth.user) return json({ error: "Sign in to broadcast live." }, 401);

    const { data: profile } = await admin.from("profiles").select("is_blocked,avatar_url,display_name").eq("id", auth.user.id).single();
    if (profile?.is_blocked) return json({ error: "This account cannot broadcast." }, 403);

    const body = await req.json().catch(() => ({}));
    const action = String(body.action ?? "");
    const streamId = String(body.streamId ?? "");

    if (action === "create") {
      const title = String(body.title ?? "").trim();
      const description = String(body.description ?? "").trim().slice(0, 1000);
      const category = String(body.category ?? "Community").trim().slice(0, 60);
      if (title.length < 3 || title.length > 100) return json({ error: "Use a title between 3 and 100 characters." }, 400);

      const { data: active } = await admin.from("live_streams").select("id").eq("owner_id", auth.user.id).eq("status", "live").limit(1);
      if (active?.length) return json({ error: "Stop your current broadcast before creating another one." }, 409);

      const cfToken = Deno.env.get("CLOUDFLARE_STREAM_API_TOKEN");
      const { data: settings } = await admin.from("tv_live_settings").select("cf_account_id").eq("id", 1).single();
      if (!cfToken || !settings?.cf_account_id) {
        return json({ error: "Public live is not configured yet. An admin must add Cloudflare Stream in SONI TV LIVE → Cloudflare.", notConfigured: true }, 200);
      }

      const cfResponse = await fetch(`https://api.cloudflare.com/client/v4/accounts/${settings.cf_account_id}/stream/live_inputs`, {
        method: "POST",
        headers: { Authorization: `Bearer ${cfToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          enabled: true,
          meta: { name: title, owner: auth.user.id },
          recording: { mode: "off" },
        }),
      });
      const cfBody = await cfResponse.json();
      if (!cfResponse.ok || !cfBody.success || !cfBody.result?.uid || !cfBody.result?.webRTC?.url) {
        return json({ error: `Cloudflare could not create the live input: ${cfBody.errors?.[0]?.message ?? cfResponse.status}` }, 502);
      }

      const input = cfBody.result;
      const playbackUrl = `https://videodelivery.net/${input.uid}/manifest/video.m3u8`;
      const { data: stream, error: insertError } = await admin.from("live_streams").insert({
        title,
        description,
        category,
        stream_url: playbackUrl,
        thumbnail_url: profile?.avatar_url || null,
        logo_url: profile?.avatar_url || null,
        status: "offline",
        approval_status: "pending",
        created_by: auth.user.id,
        owner_id: auth.user.id,
        cloudflare_live_input_id: input.uid,
        viewer_count: 0,
      }).select("*").single();
      if (insertError || !stream) {
        await fetch(`https://api.cloudflare.com/client/v4/accounts/${settings.cf_account_id}/stream/live_inputs/${input.uid}`, { method: "DELETE", headers: { Authorization: `Bearer ${cfToken}` } });
        return json({ error: insertError?.message ?? "Could not save the broadcast." }, 500);
      }

      const { error: credentialError } = await admin.from("live_stream_credentials").insert({ stream_id: stream.id, owner_id: auth.user.id, whip_url: input.webRTC.url });
      if (credentialError) {
        await admin.from("live_streams").delete().eq("id", stream.id);
        await fetch(`https://api.cloudflare.com/client/v4/accounts/${settings.cf_account_id}/stream/live_inputs/${input.uid}`, { method: "DELETE", headers: { Authorization: `Bearer ${cfToken}` } });
        return json({ error: "Could not secure the broadcast credentials." }, 500);
      }
      return json({ stream });
    }

    const stream = await ownedStream(streamId, auth.user.id);
    if (!stream) return json({ error: "Broadcast not found." }, 404);

    if (action === "credentials") {
      const { data, error } = await admin.from("live_stream_credentials").select("whip_url").eq("stream_id", stream.id).eq("owner_id", auth.user.id).single();
      if (error || !data) return json({ error: "Broadcast credentials are unavailable." }, 404);
      return json({ whipUrl: data.whip_url });
    }

    if (action === "start") {
      if (stream.approval_status !== "approved") return json({ error: "An admin must approve this broadcast first." }, 403);
      const now = new Date().toISOString();
      const { error } = await admin.from("live_streams").update({ status: "live", started_at: now, ended_at: null, last_publish_at: now }).eq("id", stream.id).eq("owner_id", auth.user.id);
      if (error) return json({ error: error.message }, 500);
      return json({ ok: true, startedAt: now });
    }

    if (action === "heartbeat") {
      if (stream.approval_status !== "approved") return json({ error: "This broadcast is no longer approved." }, 403);
      const now = new Date().toISOString();
      const { error } = await admin.from("live_streams").update({ status: "live", last_publish_at: now }).eq("id", stream.id).eq("owner_id", auth.user.id).eq("status", "live");
      if (error) return json({ error: error.message }, 500);
      return json({ ok: true });
    }

    if (action === "stop") {
      const { error } = await admin.from("live_streams").update({ status: "offline", ended_at: new Date().toISOString(), last_publish_at: null }).eq("id", stream.id).eq("owner_id", auth.user.id);
      if (error) return json({ error: error.message }, 500);
      return json({ ok: true });
    }

    if (action === "delete") {
      const cfToken = Deno.env.get("CLOUDFLARE_STREAM_API_TOKEN");
      const { data: settings } = await admin.from("tv_live_settings").select("cf_account_id").eq("id", 1).single();
      if (cfToken && settings?.cf_account_id && stream.cloudflare_live_input_id) {
        await fetch(`https://api.cloudflare.com/client/v4/accounts/${settings.cf_account_id}/stream/live_inputs/${stream.cloudflare_live_input_id}`, { method: "DELETE", headers: { Authorization: `Bearer ${cfToken}` } });
      }
      const { error } = await admin.from("live_streams").delete().eq("id", stream.id).eq("owner_id", auth.user.id);
      if (error) return json({ error: error.message }, 500);
      return json({ ok: true });
    }

    return json({ error: "Unknown action." }, 400);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Live request failed." }, 500);
  }
});
