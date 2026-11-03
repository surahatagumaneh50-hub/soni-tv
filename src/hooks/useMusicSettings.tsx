import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface MusicCategory {
  id: string;
  label: string;
  q: string;
}

export interface FeaturedItem {
  id: string;
  title: string;
  thumbnail: string;
}

export interface MusicSettings {
  enabled: boolean;
  autoplay: boolean;
  recommendation_query: string;
  categories: MusicCategory[];
  featured_playlists: FeaturedItem[];
  featured_artists: FeaturedItem[];
  featured_videos: FeaturedItem[];
  background_playback_enabled: boolean;
  background_playback_default: boolean;
  lockscreen_controls: boolean;
  allowed_qualities: string[];
  default_quality: string;
  notification_show_artwork: boolean;
  notification_subtitle: string;
}

export const MUSIC_SETTINGS_KEY = "music_settings";

export const DEFAULT_MUSIC_SETTINGS: MusicSettings = {
  enabled: true,
  autoplay: false,
  recommendation_query: "best music mix",
  categories: [
    { id: "trending", label: "Trending", q: "trending music 2026" },
    { id: "new", label: "New Releases", q: "new music releases 2026" },
    { id: "pop", label: "Pop", q: "pop music hits" },
    { id: "hiphop", label: "Hip-Hop", q: "hip hop music" },
    { id: "afrobeats", label: "Afrobeats", q: "afrobeats music" },
    { id: "arabic", label: "Arabic", q: "arabic music" },
    { id: "french", label: "French", q: "french music" },
    { id: "spanish", label: "Spanish", q: "spanish music" },
    { id: "english", label: "English", q: "english songs" },
    { id: "soninke", label: "Soninke", q: "soninke music" },
  ],
  featured_playlists: [],
  featured_artists: [],
  featured_videos: [],
  background_playback_enabled: true,
  background_playback_default: true,
  lockscreen_controls: true,
  allowed_qualities: ["auto", "low", "medium", "high"],
  default_quality: "auto",
  notification_show_artwork: true,
  notification_subtitle: "SONI TV Music",
};


export function normalizeMusicSettings(value: unknown): MusicSettings {
  const v = (value && typeof value === "object" ? value : {}) as Partial<MusicSettings>;
  return {
    enabled: v.enabled !== false,
    autoplay: v.autoplay === true,
    recommendation_query: v.recommendation_query || DEFAULT_MUSIC_SETTINGS.recommendation_query,
    categories: Array.isArray(v.categories) && v.categories.length ? v.categories : DEFAULT_MUSIC_SETTINGS.categories,
    featured_playlists: Array.isArray(v.featured_playlists) ? v.featured_playlists : [],
    featured_artists: Array.isArray(v.featured_artists) ? v.featured_artists : [],
    featured_videos: Array.isArray(v.featured_videos) ? v.featured_videos : [],
    background_playback_enabled: v.background_playback_enabled !== false,
    background_playback_default: v.background_playback_default !== false,
    lockscreen_controls: v.lockscreen_controls !== false,
    allowed_qualities: Array.isArray(v.allowed_qualities) && v.allowed_qualities.length
      ? v.allowed_qualities
      : DEFAULT_MUSIC_SETTINGS.allowed_qualities,
    default_quality: v.default_quality || "auto",
    notification_show_artwork: v.notification_show_artwork !== false,
    notification_subtitle: v.notification_subtitle || DEFAULT_MUSIC_SETTINGS.notification_subtitle,
  };
}


export async function fetchMusicSettings(): Promise<MusicSettings> {
  const { data } = await supabase
    .from("app_settings")
    .select("value")
    .eq("key", MUSIC_SETTINGS_KEY)
    .maybeSingle();
  return normalizeMusicSettings(data?.value);
}

export function useMusicSettings() {
  const [settings, setSettings] = useState<MusicSettings>(DEFAULT_MUSIC_SETTINGS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetchMusicSettings().then((s) => {
      if (cancelled) return;
      setSettings(s);
      setLoading(false);
    });

    const channel = supabase
      .channel("music_settings_changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "app_settings", filter: `key=eq.${MUSIC_SETTINGS_KEY}` },
        (payload: any) => setSettings(normalizeMusicSettings(payload.new?.value))
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, []);

  return { settings, loading };
}
