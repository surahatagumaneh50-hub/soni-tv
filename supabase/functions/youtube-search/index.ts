const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3";

function parseDuration(iso: string): string {
  const match = iso?.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return "0:00";
  const h = parseInt(match[1] || "0");
  const m = parseInt(match[2] || "0");
  const s = parseInt(match[3] || "0");
  if (h > 0) return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const YOUTUBE_API_KEY = Deno.env.get("YOUTUBE_API_KEY");
    if (!YOUTUBE_API_KEY) throw new Error("YOUTUBE_API_KEY not configured");

    const body = await req.json().catch(() => ({}));
    const action: string = body.action || "search";
    const maxResults = Math.min(Number(body.maxResults) || 20, 50);

    const json = async (url: string) => {
      const res = await fetch(url);
      const data = await res.json();
      if (data.error) throw new Error(data.error.message || "YouTube API error");
      return data;
    };

    if (action === "search") {
      const q = String(body.q || "").trim();
      const type = ["video", "channel", "playlist"].includes(body.type) ? body.type : "video";
      if (!q) {
        return new Response(JSON.stringify({ items: [] }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const data = await json(
        `${YOUTUBE_API_BASE}/search?part=snippet&type=${type}&maxResults=${maxResults}&q=${encodeURIComponent(q)}&key=${YOUTUBE_API_KEY}`,
      );

      let durations: Record<string, string> = {};
      if (type === "video") {
        const ids = (data.items || []).map((i: any) => i.id?.videoId).filter(Boolean);
        if (ids.length) {
          const det = await json(
            `${YOUTUBE_API_BASE}/videos?part=contentDetails,statistics&id=${ids.join(",")}&key=${YOUTUBE_API_KEY}`,
          );
          for (const v of det.items || []) {
            durations[v.id] = parseDuration(v.contentDetails?.duration);
          }
        }
      }

      const items = (data.items || []).map((i: any) => ({
        type,
        id: i.id?.videoId || i.id?.channelId || i.id?.playlistId,
        title: i.snippet?.title,
        description: i.snippet?.description,
        thumbnail: i.snippet?.thumbnails?.high?.url || i.snippet?.thumbnails?.medium?.url || i.snippet?.thumbnails?.default?.url,
        channelTitle: i.snippet?.channelTitle,
        channelId: i.snippet?.channelId,
        publishedAt: i.snippet?.publishedAt,
        duration: durations[i.id?.videoId] || null,
      })).filter((i: any) => i.id);

      return new Response(JSON.stringify({ items }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "channelVideos") {
      const channelId = String(body.channelId || "");
      if (!channelId) throw new Error("channelId required");
      const data = await json(
        `${YOUTUBE_API_BASE}/search?part=snippet&type=video&order=date&channelId=${channelId}&maxResults=${maxResults}&key=${YOUTUBE_API_KEY}`,
      );
      const items = (data.items || []).map((i: any) => ({
        type: "video",
        id: i.id?.videoId,
        title: i.snippet?.title,
        thumbnail: i.snippet?.thumbnails?.high?.url || i.snippet?.thumbnails?.medium?.url,
        channelTitle: i.snippet?.channelTitle,
        publishedAt: i.snippet?.publishedAt,
      })).filter((i: any) => i.id);
      return new Response(JSON.stringify({ items }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "playlistVideos") {
      const playlistId = String(body.playlistId || "");
      if (!playlistId) throw new Error("playlistId required");
      const data = await json(
        `${YOUTUBE_API_BASE}/playlistItems?part=snippet&playlistId=${playlistId}&maxResults=${maxResults}&key=${YOUTUBE_API_KEY}`,
      );
      const items = (data.items || []).map((i: any) => ({
        type: "video",
        id: i.snippet?.resourceId?.videoId,
        title: i.snippet?.title,
        thumbnail: i.snippet?.thumbnails?.high?.url || i.snippet?.thumbnails?.medium?.url,
        channelTitle: i.snippet?.videoOwnerChannelTitle || i.snippet?.channelTitle,
        publishedAt: i.snippet?.publishedAt,
      })).filter((i: any) => i.id);
      return new Response(JSON.stringify({ items }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    throw new Error("Unknown action");
  } catch (e) {
    console.error("youtube-search error", e);
    return new Response(JSON.stringify({ error: (e as Error).message, items: [] }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
