import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Tv, Radio, Play, Search, Loader2 } from "lucide-react";

interface TVItem {
  id: string;
  title: string;
  thumbnail: string;
  duration: string;
  category: string;
  isLive?: boolean;
  routeId: string;
}

interface TVRow {
  title: string;
  items: TVItem[];
}

const CATEGORY_ROWS: { key: string; title: string }[] = [
  { key: "movies", title: "🎬 Movies & Series" },
  { key: "music", title: "🎵 Music" },
  { key: "religion", title: "🕌 Religion" },
  { key: "community", title: "🤝 Community" },
  { key: "culture", title: "🏺 Culture & Heritage" },
  { key: "histories", title: "📜 Histories" },
  { key: "education", title: "📚 Education" },
  { key: "kids", title: "👶 Kids" },
];

const YT_MAP: Record<string, string> = {
  Movies: "movies",
  Music: "music",
  "Songs & Nasheeds": "music",
  Community: "community",
  "News & Community": "community",
  Religion: "religion",
  "Quran in Soninke": "religion",
  "Islamic Lessons": "religion",
  Culture: "culture",
  "History & Culture": "histories",
  Histories: "histories",
  "Language Learning": "education",
  "Kids Content": "kids",
};

const TVPage = () => {
  const navigate = useNavigate();
  const [rows, setRows] = useState<TVRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [focus, setFocus] = useState({ row: 0, col: 0 });
  const cellRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const load = async () => {
      const [videosRes, ytRes, streamsRes] = await Promise.all([
        supabase.from("videos").select("*").eq("status", "published").order("created_at", { ascending: false }),
        supabase.from("youtube_videos").select("*").eq("status", "approved").order("published_at", { ascending: false }),
        supabase.from("live_streams").select("*").order("created_at", { ascending: false }),
      ]);

      const all: TVItem[] = [];

      (videosRes.data || []).forEach((v: any) => {
        all.push({
          id: v.id,
          routeId: v.id,
          title: v.title,
          thumbnail: v.thumbnail_url || "",
          duration: v.duration || "",
          category: (v.category || "").toLowerCase(),
        });
      });

      (ytRes.data || []).forEach((v: any) => {
        all.push({
          id: `yt-${v.youtube_video_id}`,
          routeId: `yt-${v.youtube_video_id}`,
          title: v.title,
          thumbnail: v.thumbnail_url || `https://img.youtube.com/vi/${v.youtube_video_id}/hqdefault.jpg`,
          duration: v.duration || "",
          category: YT_MAP[v.category] || (v.category || "culture").toLowerCase(),
        });
      });

      const live: TVItem[] = (streamsRes.data || [])
        .filter((s: any) => s.status === "live")
        .map((s: any) => ({
          id: s.id,
          routeId: s.id,
          title: s.title,
          thumbnail: s.thumbnail_url || s.logo_url || "",
          duration: "LIVE",
          category: "live",
          isLive: true,
        }));

      const built: TVRow[] = [];
      if (live.length) built.push({ title: "🔴 Live Channels", items: live });
      built.push({ title: "🔥 Featured", items: all.slice(0, 20) });
      CATEGORY_ROWS.forEach(({ key, title }) => {
        const items = all.filter((v) => v.category === key);
        if (items.length) built.push({ title, items: items.slice(0, 20) });
      });

      setRows(built.filter((r) => r.items.length > 0));
      setLoading(false);
    };
    load();
  }, []);

  const open = (item: TVItem) => {
    navigate(item.isLive ? `/tv/live/${item.routeId}` : `/tv/watch/${item.routeId}`);
  };

  useEffect(() => {
    const el = cellRefs.current[`${focus.row}-${focus.col}`];
    el?.focus();
    el?.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
  }, [focus, rows]);

  const handleKey = (e: React.KeyboardEvent) => {
    if (!rows.length) return;
    const rowItems = rows[focus.row]?.items || [];
    if (e.key === "ArrowRight") {
      e.preventDefault();
      setFocus((f) => ({ ...f, col: Math.min(f.col + 1, rowItems.length - 1) }));
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      setFocus((f) => ({ ...f, col: Math.max(f.col - 1, 0) }));
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setFocus((f) => {
        const row = Math.min(f.row + 1, rows.length - 1);
        return { row, col: Math.min(f.col, rows[row].items.length - 1) };
      });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setFocus((f) => {
        const row = Math.max(f.row - 1, 0);
        return { row, col: Math.min(f.col, rows[row].items.length - 1) };
      });
    } else if (e.key === "Enter") {
      const item = rows[focus.row]?.items[focus.col];
      if (item) open(item);
    }
  };

  const totalItems = useMemo(() => rows.reduce((n, r) => n + r.items.length, 0), [rows]);

  return (
    <div
      className="min-h-screen bg-background text-foreground outline-none"
      tabIndex={0}
      onKeyDown={handleKey}
    >
      <header className="sticky top-0 z-20 flex items-center justify-between gap-6 px-10 py-6 bg-gradient-to-b from-background via-background/95 to-transparent">
        <div className="flex items-center gap-4">
          <span className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
            <Tv className="w-7 h-7 text-primary-foreground" />
          </span>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">SONI TV</h1>
            <p className="text-base text-muted-foreground">Big screen mode — use the arrow keys and OK</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate("/search")}
            className="flex items-center gap-2 px-5 py-3 rounded-xl bg-card border border-border text-lg focus:outline-none focus:ring-4 focus:ring-primary/60"
          >
            <Search className="w-5 h-5" /> Search
          </button>
          <button
            onClick={() => navigate("/")}
            className="px-5 py-3 rounded-xl bg-card border border-border text-lg focus:outline-none focus:ring-4 focus:ring-primary/60"
          >
            Exit TV mode
          </button>
        </div>
      </header>

      {loading ? (
        <div className="flex items-center justify-center py-40">
          <Loader2 className="w-12 h-12 animate-spin text-primary" />
        </div>
      ) : totalItems === 0 ? (
        <div className="flex flex-col items-center justify-center py-40 text-center">
          <Tv className="w-16 h-16 text-muted-foreground mb-4" />
          <p className="text-2xl font-semibold">No content available yet</p>
        </div>
      ) : (
        <main className="pb-20 space-y-12">
          {rows.map((row, rIdx) => (
            <section key={row.title}>
              <h2 className="px-10 mb-4 text-2xl font-bold">{row.title}</h2>
              <div className="flex gap-6 overflow-x-auto px-10 pb-4 scrollbar-hide">
                {row.items.map((item, cIdx) => (
                  <button
                    key={item.id}
                    ref={(el) => { cellRefs.current[`${rIdx}-${cIdx}`] = el; }}
                    onClick={() => open(item)}
                    onFocus={() => setFocus({ row: rIdx, col: cIdx })}
                    className="group shrink-0 w-[22rem] text-left rounded-2xl overflow-hidden bg-card border-2 border-transparent transition-all duration-200 focus:outline-none focus:border-primary focus:scale-105 focus:shadow-glow"
                  >
                    <div className="relative aspect-video bg-muted">
                      {item.thumbnail ? (
                        <img src={item.thumbnail} alt={item.title} loading="lazy" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Play className="w-10 h-10 text-muted-foreground" />
                        </div>
                      )}
                      {item.isLive ? (
                        <span className="absolute top-3 left-3 flex items-center gap-1.5 px-3 py-1 rounded-full bg-destructive text-destructive-foreground text-sm font-bold">
                          <Radio className="w-4 h-4" /> LIVE
                        </span>
                      ) : item.duration ? (
                        <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-md bg-background/80 text-sm font-medium">
                          {item.duration}
                        </span>
                      ) : null}
                    </div>
                    <div className="p-4">
                      <p className="text-lg font-semibold line-clamp-2">{item.title}</p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </main>
      )}
    </div>
  );
};

export default TVPage;
