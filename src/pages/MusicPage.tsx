import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { ArrowLeft, Music, Search, Play, ListMusic, RefreshCw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { BottomNav } from "@/components/BottomNav";
import { InFeedAdBanner } from "@/components/InFeedAdBanner";
import { supabase } from "@/integrations/supabase/client";
import { useMusicPlayer, getRecentTracks, type Track } from "@/hooks/useMusicPlayer";
import { useFavorites } from "@/hooks/useFavorites";
import { cn } from "@/lib/utils";
import { useMusicSettings } from "@/hooks/useMusicSettings";

interface YtItem {
  id: string;
  title: string;
  thumbnail: string;
  channelTitle: string;
  duration?: string | null;
  description?: string;
}

const toTrack = (i: YtItem): Track => ({
  id: i.id,
  title: i.title,
  artist: i.channelTitle,
  thumbnail: i.thumbnail,
  duration: i.duration,
});

const ytSearch = async (q: string, type: "video" | "channel" | "playlist" = "video", maxResults = 12) => {
  const { data, error } = await supabase.functions.invoke("youtube-search", {
    body: { action: "search", q, type, maxResults },
  });
  if (error) throw error;
  return (data?.items || []) as YtItem[];
};

function TrackRow({ track, onPlay }: { track: Track; onPlay: () => void }) {
  return (
    <button
      onClick={onPlay}
      className="w-full flex items-center gap-3 p-2 rounded-2xl bg-card/60 backdrop-blur-sm border border-border/50 hover:border-primary/50 hover:bg-card transition-all text-left group"
    >
      <div className="relative w-16 h-16 rounded-xl overflow-hidden shrink-0">
        <img src={track.thumbnail} alt={track.title} loading="lazy" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <Play className="w-5 h-5 text-white fill-white" />
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-foreground line-clamp-2">{track.title}</p>
        <p className="text-xs text-muted-foreground truncate mt-0.5">{track.artist}</p>
      </div>
      {track.duration && <span className="text-[11px] text-muted-foreground shrink-0">{track.duration}</span>}
    </button>
  );
}

function TrackTile({ track, onPlay }: { track: Track; onPlay: () => void }) {
  return (
    <button onClick={onPlay} className="w-40 shrink-0 text-left group">
      <div className="relative w-40 h-40 rounded-2xl overflow-hidden border border-border/50">
        <img src={track.thumbnail} alt={track.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
        <div className="absolute bottom-2 right-2 w-9 h-9 rounded-full bg-primary flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <Play className="w-4 h-4 text-primary-foreground fill-current ml-0.5" />
        </div>
      </div>
      <p className="mt-2 text-xs font-semibold line-clamp-2">{track.title}</p>
      <p className="text-[11px] text-muted-foreground truncate">{track.artist}</p>
    </button>
  );
}

function Section({
  title, items, loading, onPlay, action,
}: { title: string; items: Track[]; loading: boolean; onPlay: (t: Track, list: Track[]) => void; action?: React.ReactNode }) {
  if (!loading && items.length === 0) return null;
  return (
    <section className="mt-7">
      <div className="flex items-center justify-between px-4 mb-3">
        <h2 className="text-base font-bold text-foreground">{title}</h2>
        {action}
      </div>
      <div className="flex gap-3 overflow-x-auto px-4 pb-2 scrollbar-none snap-x">
        {loading
          ? Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="w-40 shrink-0">
                <Skeleton className="w-40 h-40 rounded-2xl" />
                <Skeleton className="h-3 w-32 mt-2" />
                <Skeleton className="h-3 w-20 mt-1" />
              </div>
            ))
          : items.map((t) => (
              <div key={t.id} className="snap-start">
                <TrackTile track={t} onPlay={() => onPlay(t, items)} />
              </div>
            ))}
      </div>
    </section>
  );
}

const MusicPage = () => {
  const navigate = useNavigate();
  const { playTrack, current } = useMusicPlayer();
  const { favorites } = useFavorites();
  const { settings, loading: settingsLoading } = useMusicSettings();
  const CATEGORIES = settings.categories;

  const [category, setCategory] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Track[]>([]);
  const [searching, setSearching] = useState(false);

  const [trending, setTrending] = useState<Track[]>([]);
  const [recommended, setRecommended] = useState<Track[]>([]);
  const [playlists, setPlaylists] = useState<YtItem[]>([]);
  const [artists, setArtists] = useState<YtItem[]>([]);
  const [local, setLocal] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(!navigator.onLine);
  const recent = useMemo(() => getRecentTracks(), [current]);

  const activeCat = CATEGORIES.find((c) => c.id === category) || CATEGORIES[0];
  const autoplayedRef = useRef(false);

  const loadFeed = useCallback(async () => {
    if (!activeCat) return;
    setLoading(true);
    try {
      const seed = favorites[0]?.video_title?.split("-")[0]?.trim();
      const [tr, rec, pl, ar, localRes, ytRes] = await Promise.all([
        ytSearch(activeCat.q, "video", 15).catch(() => []),
        ytSearch(seed ? `${seed} music mix` : settings.recommendation_query, "video", 12).catch(() => []),
        ytSearch(`${activeCat.label} music playlist`, "playlist", 10).catch(() => []),
        ytSearch(`${activeCat.label} music artist`, "channel", 10).catch(() => []),
        supabase.from("videos").select("*").eq("status", "published").ilike("category", "music").order("created_at", { ascending: false }),
        supabase.from("youtube_videos").select("*").eq("status", "approved").in("category", ["Music", "Songs & Nasheeds"]).order("published_at", { ascending: false }),
      ]);
      setTrending(tr.map(toTrack));
      if (settings.autoplay && !autoplayedRef.current && tr.length) {
        autoplayedRef.current = true;
        const list = tr.map(toTrack);
        playTrack(list[0], list);
      }
      setRecommended(rec.map(toTrack));
      setPlaylists([...settings.featured_playlists.map((f) => ({ ...f, channelTitle: "" })) as YtItem[], ...pl]);
      setArtists([...settings.featured_artists.map((f) => ({ ...f, channelTitle: "" })) as YtItem[], ...ar]);
      const localTracks: Track[] = [];
      (ytRes.data || []).forEach((v: any) =>
        localTracks.push({
          id: v.youtube_video_id,
          title: v.title,
          artist: v.channel_name || "SONI TV",
          thumbnail: v.thumbnail_url || `https://img.youtube.com/vi/${v.youtube_video_id}/hqdefault.jpg`,
          duration: v.duration,
        })
      );
      setLocal(localTracks);
      // native videos still open in the normal watch page
      if ((localRes.data || []).length === 0 && localTracks.length === 0) setLocal([]);
    } finally {
      setLoading(false);
    }
  }, [activeCat, favorites, settings, playTrack]);

  useEffect(() => { loadFeed(); }, [loadFeed]);

  useEffect(() => {
    if (!settingsLoading && !category && CATEGORIES[0]) setCategory(CATEGORIES[0].id);
  }, [settingsLoading, category, CATEGORIES]);

  useEffect(() => {
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);

  useEffect(() => {
    if (!query.trim()) { setResults([]); return; }
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const items = await ytSearch(`${query} music`, "video", 20);
        setResults(items.map(toTrack));
      } catch { setResults([]); }
      setSearching(false);
    }, 450);
    return () => clearTimeout(t);
  }, [query]);

  const play = (t: Track, list: Track[]) => playTrack(t, list);

  if (!settingsLoading && !settings.enabled) {
    return (
      <div className="min-h-screen bg-background pb-40 flex flex-col">
        <div className="flex-1 flex flex-col items-center justify-center text-center px-8 gap-4">
          <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center">
            <Music className="w-8 h-8 text-muted-foreground" />
          </div>
          <h1 className="text-xl font-bold">Music is currently unavailable</h1>
          <p className="text-sm text-muted-foreground max-w-sm">
            The Music section has been turned off by the SONI TV team. Please check back later.
          </p>
          <Button onClick={() => navigate("/")}>Back to Home</Button>
        </div>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-40">
      {/* Gradient header */}
      <header className="sticky top-0 z-40 bg-gradient-to-br from-primary/25 via-accent/15 to-background backdrop-blur-xl border-b border-border/50">
        <div className="flex items-center gap-3 px-4 pt-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)} aria-label="Go back">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg">
            <Music className="w-5 h-5 text-primary-foreground" />
          </div>
          <h1 className="text-lg font-bold flex-1">Music</h1>
          <Button variant="ghost" size="icon" onClick={loadFeed} aria-label="Refresh">
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          </Button>
        </div>

        <div className="px-4 pt-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search songs, artists, albums..."
              className="pl-9 rounded-full bg-card/70 backdrop-blur-md border-border/60"
            />
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto px-4 py-3 scrollbar-none">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setCategory(c.id)}
              className={cn(
                "px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-all",
                category === c.id
                  ? "bg-primary text-primary-foreground border-primary shadow"
                  : "bg-card/60 backdrop-blur-sm text-muted-foreground border-border/60 hover:text-foreground"
              )}
            >
              {c.label}
            </button>
          ))}
        </div>
      </header>

      <main>
        {offline && (
          <div className="mx-4 mt-4 p-3 rounded-2xl bg-muted/60 border border-border text-xs text-muted-foreground">
            You're offline — showing recently played tracks. Streaming will resume when you reconnect.
          </div>
        )}

        {query.trim() ? (
          <div className="px-4 pt-4 space-y-2">
            {searching
              ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)
              : results.length === 0
                ? <p className="text-sm text-muted-foreground text-center py-16">No results for “{query}”</p>
                : results.map((t) => <TrackRow key={t.id} track={t} onPlay={() => play(t, results)} />)}
          </div>
        ) : (
          <>
            {settings.featured_videos.length > 0 && (() => {
              const fv = settings.featured_videos.map((f) => ({ id: f.id, title: f.title, artist: "SONI TV Music", thumbnail: f.thumbnail } as Track));
              const hero = fv[0];
              return (
                <>
                  <button onClick={() => play(hero, fv)} className="relative mx-4 mt-4 block w-[calc(100%-2rem)] aspect-video rounded-3xl overflow-hidden border border-border/50 text-left group shadow-xl">
                    <img src={hero.thumbnail} alt={hero.title} className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    <div className="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-4 flex items-end gap-3">
                      <div className="flex-1 min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-primary">Featured</span>
                        <p className="text-base font-bold text-foreground line-clamp-2">{hero.title}</p>
                      </div>
                      <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center shadow-lg shrink-0">
                        <Play className="w-5 h-5 text-primary-foreground fill-current ml-0.5" />
                      </div>
                    </div>
                  </button>
                  {fv.length > 1 && <Section title="Featured Music Videos" items={fv.slice(1)} loading={false} onPlay={(t) => play(t, fv)} />}
                </>
              );
            })()}
            {recent.length > 0 && (
              <Section title="Recently Played" items={recent} loading={false} onPlay={play} />
            )}

            <div className="px-4 mt-6"><InFeedAdBanner index={0} screen="music" /></div>

            <Section title={`${activeCat?.label ?? "Trending"} Music`} items={trending} loading={loading} onPlay={play} />
            <Section title="Recommended For You" items={recommended} loading={loading} onPlay={play} />
            {local.length > 0 && <Section title="From SONI TV" items={local} loading={false} onPlay={play} />}

            {/* Playlists */}
            <section className="mt-7">
              <h2 className="text-base font-bold px-4 mb-3">Playlists</h2>
              <div className="flex gap-3 overflow-x-auto px-4 pb-2 scrollbar-none">
                {loading
                  ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="w-44 h-32 rounded-2xl shrink-0" />)
                  : playlists.map((p) => (
                      <button
                        key={p.id}
                        onClick={async () => {
                          const { data } = await supabase.functions.invoke("youtube-search", {
                            body: { action: "playlistVideos", playlistId: p.id, maxResults: 40 },
                          });
                          const tracks = (data?.items || []).map(toTrack);
                          if (tracks.length) play(tracks[0], tracks);
                        }}
                        className="w-44 shrink-0 text-left group"
                      >
                        <div className="relative w-44 h-28 rounded-2xl overflow-hidden border border-border/50">
                          <img src={p.thumbnail} alt={p.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                          <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                            <ListMusic className="w-6 h-6 text-white" />
                          </div>
                        </div>
                        <p className="mt-2 text-xs font-semibold line-clamp-2">{p.title}</p>
                      </button>
                    ))}
              </div>
            </section>

            {/* Artists */}
            <section className="mt-7">
              <h2 className="text-base font-bold px-4 mb-3">Popular Artists</h2>
              <div className="flex gap-4 overflow-x-auto px-4 pb-2 scrollbar-none">
                {loading
                  ? Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="w-20 h-20 rounded-full shrink-0" />)
                  : artists.map((a) => (
                      <button
                        key={a.id}
                        onClick={async () => {
                          const { data } = await supabase.functions.invoke("youtube-search", {
                            body: { action: "channelVideos", channelId: a.id, maxResults: 30 },
                          });
                          const tracks = (data?.items || []).map(toTrack);
                          if (tracks.length) play(tracks[0], tracks);
                        }}
                        className="w-20 shrink-0 text-center"
                      >
                        <img src={a.thumbnail} alt={a.title} loading="lazy" className="w-20 h-20 rounded-full object-cover border border-border/60" />
                        <p className="mt-2 text-[11px] font-medium line-clamp-2">{a.title}</p>
                      </button>
                    ))}
              </div>
            </section>

            <div className="px-4 mt-8"><InFeedAdBanner index={1} screen="music" /></div>
          </>
        )}
      </main>

      <BottomNav />
    </div>
  );
};

export default MusicPage;
