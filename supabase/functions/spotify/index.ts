import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

let cached: { token: string; exp: number } | null = null;
async function spotifyToken() {
  if (cached && cached.exp > Date.now() + 30_000) return cached.token;
  const id = Deno.env.get("SPOTIFY_CLIENT_ID"), secret = Deno.env.get("SPOTIFY_CLIENT_SECRET");
  if (!id || !secret) throw new Error("Spotify keys are not configured");
  const r = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { Authorization: "Basic " + btoa(`${id}:${secret}`), "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
  });
  const d = await r.json();
  if (!r.ok) throw new Error(`Spotify auth failed: ${d.error_description || d.error || r.status}`);
  cached = { token: d.access_token, exp: Date.now() + d.expires_in * 1000 };
  return cached.token;
}
async function sp(path: string, retry = true): Promise<any> {
  const r = await fetch(`https://api.spotify.com/v1${path}`, { headers: { Authorization: `Bearer ${await spotifyToken()}` } });
  if (r.status === 401 && retry) { cached = null; return sp(path, false); }
  if (r.status === 429) throw new Error("Spotify is busy, try again in a minute");
  const text = await r.text();
  let d: any = {}; try { d = JSON.parse(text); } catch { /* plain text */ }
  if (!r.ok) {
    if (/premium/i.test(text)) throw new Error("Spotify needs the owner of the Spotify developer app to have an active Spotify Premium subscription.");
    throw new Error(`Spotify error: ${d?.error?.message || text.slice(0, 200) || r.status}`);
  }
  return d;
}
const img = (imgs?: { url: string }[]) => imgs?.[0]?.url ?? null;

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("search"), q: z.string().min(1).max(200), type: z.enum(["artist", "track", "album"]) }),
  z.object({ action: z.literal("import_artist"), artistId: z.string().regex(/^[A-Za-z0-9]{10,40}$/) }),
]);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const parsed = Body.safeParse(await req.json());
    if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
    const body = parsed.data;

    if (body.action === "search") {
      const d = await sp(`/search?type=${body.type}&limit=10&q=${encodeURIComponent(body.q)}`);
      const items = (d[`${body.type}s`]?.items || []).filter(Boolean).map((i: any) => ({
        id: i.id, name: i.name, url: i.external_urls?.spotify,
        image: img(i.images) ?? img(i.album?.images),
        subtitle: body.type === "artist" ? (i.genres || []).slice(0, 2).join(", ")
          : (i.artists || []).map((a: any) => a.name).join(", "),
      }));
      return json({ items });
    }

    // import_artist: admins only
    const auth = req.headers.get("Authorization") || "";
    const url = Deno.env.get("SUPABASE_URL")!;
    const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
    const { data: u } = await userClient.auth.getUser();
    if (!u?.user) return json({ error: "Please sign in" }, 401);
    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: roles } = await admin.from("user_roles").select("role").eq("user_id", u.user.id);
    if (!roles?.some((r: any) => ["super_admin", "content_admin", "editor"].includes(r.role)))
      return json({ error: "Admins only" }, 403);

    const a = await sp(`/artists/${body.artistId}`);
    const aUrl = a.external_urls?.spotify;
    let { data: artistRow } = await admin.from("music_artists").select("id").eq("spotify_url", aUrl).maybeSingle();
    if (!artistRow) {
      const ins = await admin.from("music_artists").insert({ name: a.name, image_url: img(a.images), spotify_url: aUrl }).select("id").single();
      if (ins.error) throw ins.error;
      artistRow = ins.data;
    }
    const artistDbId = artistRow!.id;

    const albums: any[] = [];
    let next: string | null = `/artists/${body.artistId}/albums?include_groups=album,single&limit=10`;
    while (next && albums.length < 50) {
      const d = await sp(next);
      albums.push(...d.items);
      next = d.next ? d.next.replace("https://api.spotify.com/v1", "") : null;
    }

    let newAlbums = 0, newTracks = 0;
    const { data: existingT } = await admin.from("music_tracks").select("spotify_url").eq("artist_id", artistDbId);
    const haveT = new Set((existingT || []).map((t: any) => t.spotify_url));
    for (const al of albums) {
      const alUrl = al.external_urls?.spotify;
      let { data: alRow } = await admin.from("music_albums").select("id").eq("spotify_url", alUrl).maybeSingle();
      if (!alRow) {
        const ins = await admin.from("music_albums").insert({
          title: al.name, artist_id: artistDbId, cover_url: img(al.images), spotify_url: alUrl,
          release_year: parseInt(String(al.release_date || "").slice(0, 4)) || null,
        }).select("id").single();
        if (ins.error) throw ins.error;
        alRow = ins.data; newAlbums++;
      }
      const tr = await sp(`/albums/${al.id}/tracks?limit=50`);
      const rows = (tr.items || []).filter((t: any) => t?.external_urls?.spotify && !haveT.has(t.external_urls.spotify))
        .map((t: any, i: number) => ({
          title: t.name, artist_id: artistDbId, album_id: alRow!.id, cover_url: img(al.images),
          spotify_url: t.external_urls.spotify, sort_order: t.track_number ?? i,
        }));
      if (rows.length) {
        const ins = await admin.from("music_tracks").insert(rows);
        if (ins.error) throw ins.error;
        rows.forEach((r: any) => haveT.add(r.spotify_url));
        newTracks += rows.length;
      }
    }
    return json({ ok: true, artist: a.name, albums: albums.length, newAlbums, newTracks });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : String(e) }, 200);
  }
});
