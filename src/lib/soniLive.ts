import { supabase } from "@/integrations/supabase/client";

// New tables may not be in generated types yet; use a loosely-typed client.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const db = supabase as any;

export type LiveStatus = "offline" | "starting" | "live" | "error";

export interface LiveSettings {
  id: number;
  enabled: boolean;
  title: string;
  description: string;
  stream_url: string;
  status: LiveStatus;
  thumbnail_url: string;
  cf_account_id: string;
  cf_live_input_id: string;
  cf_playback_url: string;
  updated_at: string;
  mode: "stream" | "playlist";
  playlist_started_at: string;
}

export interface Program {
  id: string;
  title: string;
  description: string;
  thumbnail_url: string;
  video_url: string;
  duration_minutes: number;
  category: string;
  language: string;
  status: "draft" | "published";
  is_featured: boolean;
  sort_order: number;
  created_at: string;
}

export interface ScheduleEntry {
  id: string;
  program_id: string;
  air_date: string;
  start_time: string;
  end_time: string;
  repeat: "once" | "daily" | "weekly";
}

export interface TvAd {
  id: string;
  title: string;
  image_url: string;
  video_url: string;
  target_url: string;
  ad_type: "banner" | "image" | "video" | "fullscreen" | "card";
  position: "above_player" | "below_player" | "above_nav" | "below_nav";
  enabled: boolean;
  start_date: string | null;
  end_date: string | null;
}

export const PROGRAM_CATEGORIES = [
  "News", "Entertainment", "Religion", "Education", "Culture", "Sports",
  "Music", "Kids", "Documentary", "Movies", "Other",
];

export const isHls = (url: string) => /\.m3u8(\?|$)/i.test(url);

export const validateStreamUrl = (url: string): string | null => {
  const u = url.trim();
  if (!u) return "Please enter a video URL.";
  let parsed: URL;
  try { parsed = new URL(u); } catch { return "This is not a valid web address."; }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return "The URL must start with https://";
  if (!/\.(m3u8|mp4)(\?|$)/i.test(parsed.pathname + parsed.search)) {
    return "The URL must point to an HLS (.m3u8) or MP4 (.mp4) file.";
  }
  return null;
};

export const fetchLiveSettings = async (): Promise<LiveSettings | null> => {
  const { data } = await db.rpc("get_public_live_settings").maybeSingle();
  return data ? { ...data, cf_account_id: "", cf_live_input_id: "" } : null;
};

export const fetchAdminLiveSettings = async (): Promise<LiveSettings | null> => {
  const { data } = await db.from("tv_live_settings").select("*").eq("id", 1).maybeSingle();
  return data;
};

export const isAdActive = (ad: TvAd, today = new Date()) => {
  if (!ad.enabled) return false;
  const d = today.toISOString().slice(0, 10);
  if (ad.start_date && d < ad.start_date) return false;
  if (ad.end_date && d > ad.end_date) return false;
  return true;
};

export const logActivity = async (action: string, entityType?: string, entityId?: string | null, details?: Record<string, unknown>) => {
  const { data } = await supabase.auth.getUser();
  if (!data.user) return;
  await db.from("activity_logs").insert({
    user_id: data.user.id, action, entity_type: entityType ?? null, entity_id: entityId ?? null, details: details ?? null,
  });
};

export interface Airing { entry: ScheduleEntry; program?: Program; start: Date; end: Date }

const atTime = (day: Date, t: string) => {
  const [h, m] = t.split(":").map(Number);
  const d = new Date(day); d.setHours(h, m || 0, 0, 0); return d;
};

export const airingsFor = (entries: ScheduleEntry[], programs: Program[], days = 7, from = new Date()): Airing[] => {
  const map = new Map(programs.map((p) => [p.id, p]));
  const out: Airing[] = [];
  const base = new Date(from); base.setHours(0, 0, 0, 0);
  for (let i = -1; i < days; i++) {
    const day = new Date(base); day.setDate(base.getDate() + i);
    const ds = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
    for (const e of entries) {
      const airDate = new Date(e.air_date + "T00:00:00");
      const ok = e.repeat === "once" ? e.air_date === ds
        : e.repeat === "daily" ? day >= airDate
        : day >= airDate && day.getDay() === airDate.getDay();
      if (!ok) continue;
      const start = atTime(day, e.start_time);
      let end = atTime(day, e.end_time);
      if (end <= start) end = new Date(end.getTime() + 86400000);
      out.push({ entry: e, program: map.get(e.program_id), start, end });
    }
  }
  return out.sort((a, b) => a.start.getTime() - b.start.getTime());
};

export const nowNext = (airings: Airing[], now = new Date()) => {
  const current = airings.find((a) => a.start <= now && a.end > now) ?? null;
  const future = airings.filter((a) => a.start > now);
  return { current, next: future[0] ?? null, upcoming: future.slice(1, 6) };
};

export const fmtTime = (d: Date) => d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export interface PlaylistItem {
  id: string; title: string; video_url: string; thumbnail_url: string;
  duration_seconds: number; sort_order: number; enabled: boolean;
}

export const youTubeId = (url?: string | null): string | null => {
  if (!url) return null;
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|live\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : null;
};

/** Where the looping channel is right now: same position for every viewer. */
export const playlistPosition = (items: PlaylistItem[], startedAt: string, now = Date.now()) => {
  const total = items.reduce((s, i) => s + i.duration_seconds, 0);
  if (!items.length || total <= 0) return null;
  let t = Math.max(0, Math.floor((now - new Date(startedAt).getTime()) / 1000)) % total;
  for (let i = 0; i < items.length; i++) {
    if (t < items[i].duration_seconds) return { index: i, offset: t };
    t -= items[i].duration_seconds;
  }
  return { index: 0, offset: 0 };
};
