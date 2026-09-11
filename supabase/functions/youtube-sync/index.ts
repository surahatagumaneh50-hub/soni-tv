import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3";

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  "Quran in Soninke": ["quran", "coran", "sourate", "surah", "recitation", "tilawa"],
  "Islamic Lessons": ["islam", "lesson", "khutba", "sermon", "dars", "islamic", "mosque", "imam"],
  "Language Learning": ["lesson", "learn", "class", "language", "grammar", "vocabulary", "teaching", "apprendre"],
  "History & Culture": ["history", "culture", "heritage", "tradition", "ancient", "story", "stories", "histoire"],
  "Songs & Nasheeds": ["song", "music", "nasheed", "chant", "chanson", "singing", "artist"],
  "Kids Content": ["kids", "children", "enfant", "cartoon", "animation", "nursery"],
  "News & Community": ["news", "community", "event", "meeting", "association", "diaspora", "actualité"],
};

function categorizeVideo(title: string, description: string): string {
  const text = `${title} ${description}`.toLowerCase();
  let bestCategory = "Uncategorized";
  let bestScore = 0;

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    let score = 0;
    for (const kw of keywords) {
      if (text.includes(kw)) score++;
    }
    if (score > bestScore) {
      bestScore = score;
      bestCategory = category;
    }
  }
  return bestCategory;
}

function parseDuration(iso: string): string {
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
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

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Validate admin auth
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const anonClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: claimsData, error: claimsError } = await anonClient.auth.getClaims(
      authHeader.replace("Bearer ", "")
    );
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = claimsData.claims.sub as string;

    // Check admin
    const { data: isAdmin } = await supabase.rpc("is_admin", { _user_id: userId });
    if (!isAdmin) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { action, ...params } = await req.json();

    if (action === "search_keywords") {
      // Fetch active keywords and search YouTube for each
      const { data: keywords } = await supabase
        .from("youtube_keywords")
        .select("*")
        .eq("is_active", true);

      let totalImported = 0;

      for (const kw of keywords || []) {
        const searchUrl = `${YOUTUBE_API_BASE}/search?part=snippet&q=${encodeURIComponent(kw.keyword)}&type=video&maxResults=${params.maxResults || 25}&order=relevance&key=${YOUTUBE_API_KEY}`;
        const searchRes = await fetch(searchUrl);
        const searchData = await searchRes.json();

        if (!searchData.items) continue;

        const videoIds = searchData.items.map((item: any) => item.id.videoId).join(",");
        const detailsUrl = `${YOUTUBE_API_BASE}/videos?part=snippet,contentDetails,statistics&id=${videoIds}&key=${YOUTUBE_API_KEY}`;
        const detailsRes = await fetch(detailsUrl);
        const detailsData = await detailsRes.json();

        for (const video of detailsData.items || []) {
          const category = categorizeVideo(video.snippet.title, video.snippet.description || "");

          const { error } = await supabase.from("youtube_videos").upsert(
            {
              youtube_video_id: video.id,
              title: video.snippet.title,
              description: video.snippet.description,
              channel_id: video.snippet.channelId,
              channel_name: video.snippet.channelTitle,
              channel_url: `https://www.youtube.com/channel/${video.snippet.channelId}`,
              thumbnail_url: video.snippet.thumbnails?.high?.url || video.snippet.thumbnails?.medium?.url,
              duration: parseDuration(video.contentDetails.duration),
              published_at: video.snippet.publishedAt,
              category,
              youtube_view_count: parseInt(video.statistics?.viewCount || "0"),
              discovery_source: "keyword",
              discovery_keyword: kw.keyword,
            },
            { onConflict: "youtube_video_id", ignoreDuplicates: false }
          );

          if (!error) totalImported++;
        }

        // Update keyword last searched
        await supabase
          .from("youtube_keywords")
          .update({ last_searched_at: new Date().toISOString(), video_count: (kw.video_count || 0) + totalImported })
          .eq("id", kw.id);
      }

      return new Response(
        JSON.stringify({ success: true, imported: totalImported }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (action === "sync_channel") {
      const { channelId } = params;
      if (!channelId) throw new Error("channelId required");

      // Get channel info
      const channelUrl = `${YOUTUBE_API_BASE}/channels?part=snippet,contentDetails&id=${channelId}&key=${YOUTUBE_API_KEY}`;
      const channelRes = await fetch(channelUrl);
      const channelData = await channelRes.json();

      if (!channelData.items?.length) {
        // Try searching by custom URL or handle
        const searchChannelUrl = `${YOUTUBE_API_BASE}/search?part=snippet&q=${encodeURIComponent(channelId)}&type=channel&maxResults=1&key=${YOUTUBE_API_KEY}`;
        const searchRes = await fetch(searchChannelUrl);
        const searchData = await searchRes.json();
        if (!searchData.items?.length) throw new Error("Channel not found");
        
        const foundChannelId = searchData.items[0].snippet.channelId;
        // Re-fetch with found ID
        const reChannelUrl = `${YOUTUBE_API_BASE}/channels?part=snippet,contentDetails&id=${foundChannelId}&key=${YOUTUBE_API_KEY}`;
        const reRes = await fetch(reChannelUrl);
        const reData = await reRes.json();
        if (!reData.items?.length) throw new Error("Channel not found");
        channelData.items = reData.items;
      }

      const channel = channelData.items[0];
      const uploadsPlaylistId = channel.contentDetails.relatedPlaylists.uploads;

      // Fetch videos from uploads playlist
      let totalImported = 0;
      let nextPageToken = "";

      do {
        const playlistUrl = `${YOUTUBE_API_BASE}/playlistItems?part=snippet&playlistId=${uploadsPlaylistId}&maxResults=50${nextPageToken ? `&pageToken=${nextPageToken}` : ""}&key=${YOUTUBE_API_KEY}`;
        const plRes = await fetch(playlistUrl);
        const plData = await plRes.json();

        if (!plData.items?.length) break;

        const videoIds = plData.items.map((item: any) => item.snippet.resourceId.videoId).join(",");
        const detailsUrl = `${YOUTUBE_API_BASE}/videos?part=snippet,contentDetails,statistics&id=${videoIds}&key=${YOUTUBE_API_KEY}`;
        const detailsRes = await fetch(detailsUrl);
        const detailsData = await detailsRes.json();

        for (const video of detailsData.items || []) {
          const category = categorizeVideo(video.snippet.title, video.snippet.description || "");

          const { error } = await supabase.from("youtube_videos").upsert(
            {
              youtube_video_id: video.id,
              title: video.snippet.title,
              description: video.snippet.description,
              channel_id: video.snippet.channelId,
              channel_name: video.snippet.channelTitle,
              channel_url: `https://www.youtube.com/channel/${video.snippet.channelId}`,
              thumbnail_url: video.snippet.thumbnails?.high?.url || video.snippet.thumbnails?.medium?.url,
              duration: parseDuration(video.contentDetails.duration),
              published_at: video.snippet.publishedAt,
              category,
              youtube_view_count: parseInt(video.statistics?.viewCount || "0"),
              discovery_source: "channel",
              discovery_keyword: channel.snippet.title,
            },
            { onConflict: "youtube_video_id", ignoreDuplicates: false }
          );
          if (!error) totalImported++;
        }

        nextPageToken = plData.nextPageToken || "";
      } while (nextPageToken && totalImported < 200);

      // Update channel last synced
      await supabase
        .from("youtube_channels")
        .update({ last_synced_at: new Date().toISOString() })
        .eq("channel_id", channel.id);

      return new Response(
        JSON.stringify({
          success: true,
          imported: totalImported,
          channel: {
            id: channel.id,
            name: channel.snippet.title,
            thumbnail: channel.snippet.thumbnails?.default?.url,
          },
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (action === "sync_playlist") {
      const { playlistId } = params;
      if (!playlistId) throw new Error("playlistId required");

      // Extract playlist ID from URL if needed
      let plId = playlistId;
      const plMatch = playlistId.match(/[?&]list=([^&]+)/);
      if (plMatch) plId = plMatch[1];

      // Get playlist info
      const plInfoUrl = `${YOUTUBE_API_BASE}/playlists?part=snippet&id=${plId}&key=${YOUTUBE_API_KEY}`;
      const plInfoRes = await fetch(plInfoUrl);
      const plInfoData = await plInfoRes.json();

      if (!plInfoData.items?.length) throw new Error("Playlist not found");
      const playlist = plInfoData.items[0];

      let totalImported = 0;
      let nextPageToken = "";

      do {
        const playlistUrl = `${YOUTUBE_API_BASE}/playlistItems?part=snippet&playlistId=${plId}&maxResults=50${nextPageToken ? `&pageToken=${nextPageToken}` : ""}&key=${YOUTUBE_API_KEY}`;
        const plRes = await fetch(playlistUrl);
        const plData = await plRes.json();

        if (!plData.items?.length) break;

        const videoIds = plData.items.map((item: any) => item.snippet.resourceId.videoId).join(",");
        const detailsUrl = `${YOUTUBE_API_BASE}/videos?part=snippet,contentDetails,statistics&id=${videoIds}&key=${YOUTUBE_API_KEY}`;
        const detailsRes = await fetch(detailsUrl);
        const detailsData = await detailsRes.json();

        for (const video of detailsData.items || []) {
          const category = categorizeVideo(video.snippet.title, video.snippet.description || "");

          const { error } = await supabase.from("youtube_videos").upsert(
            {
              youtube_video_id: video.id,
              title: video.snippet.title,
              description: video.snippet.description,
              channel_id: video.snippet.channelId,
              channel_name: video.snippet.channelTitle,
              channel_url: `https://www.youtube.com/channel/${video.snippet.channelId}`,
              thumbnail_url: video.snippet.thumbnails?.high?.url || video.snippet.thumbnails?.medium?.url,
              duration: parseDuration(video.contentDetails.duration),
              published_at: video.snippet.publishedAt,
              category,
              youtube_view_count: parseInt(video.statistics?.viewCount || "0"),
              discovery_source: "playlist",
              discovery_keyword: playlist.snippet.title,
            },
            { onConflict: "youtube_video_id", ignoreDuplicates: false }
          );
          if (!error) totalImported++;
        }

        nextPageToken = plData.nextPageToken || "";
      } while (nextPageToken && totalImported < 500);

      // Update playlist last synced
      await supabase
        .from("youtube_playlists")
        .update({ last_synced_at: new Date().toISOString(), video_count: totalImported })
        .eq("playlist_id", plId);

      return new Response(
        JSON.stringify({
          success: true,
          imported: totalImported,
          playlist: {
            id: playlist.id,
            name: playlist.snippet.title,
            thumbnail: playlist.snippet.thumbnails?.default?.url,
          },
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (action === "resolve_playlist") {
      const { playlistInput } = params;
      let plId = playlistInput;
      const plMatch = playlistInput.match(/[?&]list=([^&]+)/);
      if (plMatch) plId = plMatch[1];

      const plUrl = `${YOUTUBE_API_BASE}/playlists?part=snippet&id=${plId}&key=${YOUTUBE_API_KEY}`;
      const plRes = await fetch(plUrl);
      const plData = await plRes.json();

      if (!plData.items?.length) {
        return new Response(
          JSON.stringify({ error: "Playlist not found" }),
          { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const pl = plData.items[0];
      return new Response(
        JSON.stringify({
          id: pl.id,
          name: pl.snippet.title,
          description: pl.snippet.description,
          thumbnail: pl.snippet.thumbnails?.default?.url,
          url: `https://www.youtube.com/playlist?list=${pl.id}`,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (action === "delete_channel_videos") {
      const { channelId } = params;
      if (!channelId) throw new Error("channelId required");

      const { data, error } = await supabase
        .from("youtube_videos")
        .delete()
        .eq("channel_id", channelId)
        .select("id");

      if (error) throw error;

      return new Response(
        JSON.stringify({ success: true, deleted: data?.length || 0 }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (action === "resolve_channel") {
      // Resolve a channel URL/handle to a channel ID
      const { channelInput } = params;
      
      // Extract channel ID from various URL formats
      let resolvedId = channelInput;
      const urlPatterns = [
        /youtube\.com\/channel\/([^\/\?]+)/,
        /youtube\.com\/@([^\/\?]+)/,
        /youtube\.com\/c\/([^\/\?]+)/,
        /youtube\.com\/user\/([^\/\?]+)/,
      ];

      for (const pattern of urlPatterns) {
        const match = channelInput.match(pattern);
        if (match) {
          resolvedId = match[1];
          break;
        }
      }

      // Try direct channel ID first
      let channelUrl = `${YOUTUBE_API_BASE}/channels?part=snippet&id=${resolvedId}&key=${YOUTUBE_API_KEY}`;
      let res = await fetch(channelUrl);
      let data = await res.json();

      if (!data.items?.length) {
        // Try by handle
        channelUrl = `${YOUTUBE_API_BASE}/channels?part=snippet&forHandle=${resolvedId}&key=${YOUTUBE_API_KEY}`;
        res = await fetch(channelUrl);
        data = await res.json();
      }

      if (!data.items?.length) {
        // Search
        channelUrl = `${YOUTUBE_API_BASE}/search?part=snippet&q=${encodeURIComponent(resolvedId)}&type=channel&maxResults=1&key=${YOUTUBE_API_KEY}`;
        res = await fetch(channelUrl);
        data = await res.json();
        if (data.items?.length) {
          const foundId = data.items[0].snippet.channelId;
          channelUrl = `${YOUTUBE_API_BASE}/channels?part=snippet&id=${foundId}&key=${YOUTUBE_API_KEY}`;
          res = await fetch(channelUrl);
          data = await res.json();
        }
      }

      if (!data.items?.length) {
        return new Response(
          JSON.stringify({ error: "Channel not found" }),
          { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const ch = data.items[0];
      return new Response(
        JSON.stringify({
          id: ch.id,
          name: ch.snippet.title,
          description: ch.snippet.description,
          thumbnail: ch.snippet.thumbnails?.default?.url,
          url: `https://www.youtube.com/channel/${ch.id}`,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ error: "Unknown action" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("YouTube sync error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
