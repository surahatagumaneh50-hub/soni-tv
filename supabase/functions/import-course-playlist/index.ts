import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing auth' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const ytKey = Deno.env.get('YOUTUBE_API_KEY');
    if (!ytKey) throw new Error('YOUTUBE_API_KEY not configured');

    const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } } });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const admin = createClient(supabaseUrl, serviceKey);
    const { data: roleRow } = await admin
      .from('user_roles').select('role').eq('user_id', userData.user.id)
      .in('role', ['super_admin', 'content_admin']).maybeSingle();
    if (!roleRow) {
      return new Response(JSON.stringify({ error: 'Admin only' }), { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const body = await req.json();
    const { module_id, playlist_url, is_preview_first } = body as {
      module_id?: string; playlist_url?: string; is_preview_first?: boolean;
    };
    if (!module_id || !playlist_url) {
      return new Response(JSON.stringify({ error: 'module_id and playlist_url required' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Extract playlist id
    const m = playlist_url.match(/[?&]list=([A-Za-z0-9_-]+)/) || playlist_url.match(/^(PL[A-Za-z0-9_-]+|UU[A-Za-z0-9_-]+|OL[A-Za-z0-9_-]+)$/);
    const playlistId = m?.[1];
    if (!playlistId) {
      return new Response(JSON.stringify({ error: 'Invalid YouTube playlist URL' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Verify module exists
    const { data: mod } = await admin.from('course_modules').select('id').eq('id', module_id).maybeSingle();
    if (!mod) {
      return new Response(JSON.stringify({ error: 'Module not found' }), { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Existing lesson count for order_index
    const { count: existingCount } = await admin
      .from('course_lessons').select('id', { count: 'exact', head: true }).eq('module_id', module_id);
    let orderIdx = existingCount || 0;

    // Fetch all playlist items (paginate)
    const items: Array<{ videoId: string; title: string; description: string }> = [];
    let pageToken: string | undefined;
    do {
      const url = new URL('https://www.googleapis.com/youtube/v3/playlistItems');
      url.searchParams.set('part', 'snippet,contentDetails');
      url.searchParams.set('maxResults', '50');
      url.searchParams.set('playlistId', playlistId);
      url.searchParams.set('key', ytKey);
      if (pageToken) url.searchParams.set('pageToken', pageToken);
      const r = await fetch(url.toString());
      if (!r.ok) {
        const t = await r.text();
        throw new Error(`YouTube API error: ${t}`);
      }
      const j = await r.json();
      for (const it of j.items || []) {
        const vid = it.contentDetails?.videoId;
        if (!vid) continue;
        items.push({
          videoId: vid,
          title: it.snippet?.title || 'Untitled',
          description: it.snippet?.description || '',
        });
      }
      pageToken = j.nextPageToken;
    } while (pageToken);

    if (items.length === 0) {
      return new Response(JSON.stringify({ error: 'No videos found in playlist' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Fetch durations in batches of 50
    const durations: Record<string, string> = {};
    for (let i = 0; i < items.length; i += 50) {
      const batch = items.slice(i, i + 50).map(x => x.videoId).join(',');
      const url = new URL('https://www.googleapis.com/youtube/v3/videos');
      url.searchParams.set('part', 'contentDetails');
      url.searchParams.set('id', batch);
      url.searchParams.set('key', ytKey);
      const r = await fetch(url.toString());
      if (r.ok) {
        const j = await r.json();
        for (const v of j.items || []) {
          durations[v.id] = isoToClock(v.contentDetails?.duration || '');
        }
      }
    }

    const rows = items.map((it, idx) => ({
      module_id,
      title: it.title,
      description: it.description?.slice(0, 500) || null,
      video_url: `https://www.youtube.com/watch?v=${it.videoId}`,
      youtube_video_id: it.videoId,
      duration: durations[it.videoId] || null,
      is_preview: is_preview_first && idx === 0 && (existingCount || 0) === 0,
      order_index: orderIdx + idx,
    }));

    const { error: insErr } = await admin.from('course_lessons').insert(rows);
    if (insErr) throw insErr;

    return new Response(JSON.stringify({ imported: rows.length }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

function isoToClock(iso: string): string {
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return '';
  const h = parseInt(m[1] || '0'), min = parseInt(m[2] || '0'), s = parseInt(m[3] || '0');
  if (h) return `${h}:${String(min).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${min}:${String(s).padStart(2, '0')}`;
}
