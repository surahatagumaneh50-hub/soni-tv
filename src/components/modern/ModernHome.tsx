import { normalizeSections, displayOrder, isLinkActive, loadSetting, sanitizeCustom, customKey, type SectionCfg, type SpecialLink, type CustomSection } from "@/lib/homeLayout";
import { CustomSectionView } from "@/components/home/CustomSectionView";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, Search, User, Play, Pause, Radio, Film, GraduationCap, Music, Moon, Tv, Compass } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLiveSettings } from "@/hooks/useSoniLive";
import { InFeedAdBanner } from "@/components/InFeedAdBanner";
import heroImg from "@/assets/modern-hero.jpg";
import { cn } from "@/lib/utils";

export interface ModernItem {
  id: string; title: string; thumbnail: string; duration: string; category: string; videoUrl?: string; isNew?: boolean;
}

interface Slide { id: string; image_url: string; title: string | null; subtitle: string | null; button_label: string | null; link_url: string | null }

const CATS = [
  { label: "Live TV", icon: Tv, path: "/soni-live/watch", grad: "from-[hsl(var(--brand-pink))] to-[hsl(var(--brand-electric))]" },
  { label: "Movies", icon: Film, path: "/movies", grad: "from-[hsl(var(--brand-electric))] to-[hsl(var(--brand-sky))]" },
  { label: "Education", icon: GraduationCap, path: "/learn-soninke", grad: "from-[hsl(var(--brand-sky))] to-[hsl(var(--brand-electric))]" },
  { label: "Music", icon: Music, path: "/music", grad: "from-[hsl(var(--brand-pink))] to-[hsl(var(--brand-sky))]" },
  { label: "Religion", icon: Moon, path: "/religion", grad: "from-[hsl(var(--brand-electric))] to-[hsl(var(--brand-pink))]" },
];

function Row({ title, items, onOpen, wide }: { title: string; items: ModernItem[]; onOpen: (v: ModernItem) => void; wide?: boolean }) {
  if (!items.length) return null;
  return (
    <section className="mt-7">
      <h2 className="px-4 md:px-6 mb-3 text-lg font-bold tracking-tight">{title}</h2>
      <div className="flex gap-3 overflow-x-auto px-4 md:px-6 pb-2 snap-x scrollbar-hide">
        {items.slice(0, 20).map((v) => (
          <button key={v.id} onClick={() => onOpen(v)}
            className={cn("group snap-start shrink-0 text-left", wide ? "w-64 md:w-80" : "w-40 md:w-52")}>
            <div className={cn("relative overflow-hidden rounded-2xl bg-muted ring-1 ring-border/50", wide ? "aspect-video" : "aspect-[3/4]")}>
              {v.thumbnail && <img src={v.thumbnail} alt={v.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />}
              <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/10 to-transparent" />
              <span className="absolute right-2 top-2 rounded-md bg-background/70 px-1.5 py-0.5 text-[10px] font-semibold backdrop-blur">{v.duration}</span>
              <span className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg opacity-90 transition group-hover:scale-110">
                <Play className="h-4 w-4 fill-current" />
              </span>
            </div>
            <p className="mt-2 line-clamp-1 text-sm font-semibold">{v.title}</p>
            <p className="text-xs capitalize text-muted-foreground">{v.category}</p>
          </button>
        ))}
      </div>
    </section>
  );
}

export function ModernHome({ videos, onOpen }: { videos: ModernItem[]; onOpen: (v: ModernItem) => void }) {
  const navigate = useNavigate();
  const { settings } = useLiveSettings();
  const [slides, setSlides] = useState<Slide[]>([]);
  const [si, setSi] = useState(0);
  const [radioUrl, setRadioUrl] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const [layout, setLayout] = useState<SectionCfg[]>(normalizeSections(null));
  const [links, setLinks] = useState<SpecialLink[]>([]);
  const [custom, setCustom] = useState<CustomSection[]>([]);
  useEffect(() => {
    Promise.all([loadSetting("home_sections"), loadSetting("custom_sections")]).then(([v, c]) => {
      const cs = sanitizeCustom(c); setCustom(cs); setLayout(normalizeSections(v, cs.map(customKey)));
    });
    loadSetting<SpecialLink[]>("special_links").then((v) => Array.isArray(v) && setLinks(v));
  }, []);
  const specials = links.filter((l) => isLinkActive(l));

  useEffect(() => {
    (supabase as any).from("home_hero_slides").select("*").eq("enabled", true).order("sort_order").then(({ data }: any) => data?.length && setSlides(data));
    (supabase as any).from("app_settings").select("value").eq("key", "radio_stream_url").maybeSingle().then(({ data }: any) => {
      const v = data?.value; const url = typeof v === "string" ? v : v?.url; if (url) setRadioUrl(url);
    });
  }, []);
  useEffect(() => {
    if (slides.length < 2) return;
    const t = setInterval(() => setSi((p) => (p + 1) % slides.length), 6000);
    return () => clearInterval(t);
  }, [slides.length]);

  const slide = slides[si];
  const isLive = settings?.status === "live";
  const by = (c: string) => videos.filter((v) => v.category.toLowerCase() === c);
  const religion = by("religion");
  const toggleRadio = () => {
    if (!radioUrl) { navigate("/music"); return; }
    const a = audio.current; if (!a) return;
    if (playing) { a.pause(); setPlaying(false); } else { a.play().then(() => setPlaying(true)).catch(() => setPlaying(false)); }
  };
  const go = (url?: string | null) => { if (!url) return; /^https?:\/\//.test(url) ? window.open(url, "_blank", "noopener") : navigate(url); };

  const sectionEls: Record<string, import("react").ReactNode> = {
    special: specials.length > 0 ? (
        <section className="mt-7 flex snap-x gap-3 overflow-x-auto px-4 pb-1 md:px-6 scrollbar-hide">
          {specials.map((l) => (
            <button key={l.id} onClick={() => go(l.url)} className="relative min-w-[85%] md:min-w-[420px] snap-start overflow-hidden rounded-3xl bg-gradient-to-br from-[hsl(var(--brand-pink))] to-[hsl(var(--brand-electric))] p-5 text-left shadow-lg">
              {l.image_url && <img src={l.image_url} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />}
              <div className="relative">
                <span className="rounded-full bg-background/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest backdrop-blur">Special</span>
                <p className="mt-2 text-xl font-extrabold">{l.title}</p>
                {l.text && <p className="mt-1 text-sm text-foreground/90">{l.text}</p>}
                <span className="mt-3 inline-block rounded-full bg-foreground px-4 py-2 text-xs font-bold text-background">{l.button_label || "Open"}</span>
              </div>
            </button>
          ))}
        </section>
      ) : null,
    categories: (<>
      {/* Categories */}
      <section className="mt-6 grid grid-cols-5 gap-2 px-4 md:px-6 md:gap-4">
        {CATS.map(({ label, icon: I, path, grad }) => (
          <button key={label} onClick={() => navigate(path)} className="group flex flex-col items-center gap-2 active:scale-95 transition">
            <span className={cn("flex h-14 w-14 md:h-20 md:w-full items-center justify-center rounded-2xl bg-gradient-to-br shadow-lg transition group-hover:-translate-y-1", grad)}>
              <I className="h-6 w-6 text-accent-foreground" />
            </span>
            <span className="text-[11px] md:text-sm font-semibold">{label}</span>
          </button>
        ))}
      </section>

      </>),
    live: (<>
      {/* Live TV */}
      <section className="mt-7 px-4 md:px-6">
        <button onClick={() => navigate("/soni-live/watch")} className="group relative block w-full overflow-hidden rounded-3xl text-left ring-1 ring-border/50">
          <div className="aspect-video md:aspect-[21/8] bg-muted">
            {(settings?.thumbnail_url || heroImg) && <img src={settings?.thumbnail_url || heroImg} alt="Soninke TV Live" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />}
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-transparent" />
          <div className="absolute left-3 top-3 flex gap-2">
            <span className={cn("flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold", isLive ? "bg-destructive text-destructive-foreground" : "bg-secondary text-muted-foreground")}>
              <span className={cn("h-1.5 w-1.5 rounded-full bg-current", isLive && "animate-pulse")} /> {isLive ? "LIVE" : "OFFLINE"}
            </span>
            <span className="rounded-full bg-background/70 px-2.5 py-1 text-[11px] font-bold backdrop-blur">HD</span>
          </div>
          <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-primary/90 text-primary-foreground shadow-[var(--shadow-glow)] transition group-hover:scale-110">
            <Play className="h-7 w-7 fill-current" />
          </span>
          <div className="absolute bottom-0 p-4">
            <p className="text-xs font-semibold text-primary">Soninke TV Live</p>
            <p className="text-lg font-bold">{settings?.title || "Soninke TV Live"}</p>
            <p className="text-xs text-muted-foreground">{isLive ? "Broadcasting now" : "Currently offline — check back soon"}</p>
          </div>
        </button>
      </section>

      </>),
    popular: (<>
      <Row title="Popular Programs" items={videos.filter((v) => ["community", "culture", "education", "histories"].includes(v.category.toLowerCase()))} onOpen={onOpen} wide />

      </>),
    radio: (<>
      {/* Radio */}
      <section className="mt-7 px-4 md:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[hsl(var(--brand-electric))] via-[hsl(var(--brand-navy-2))] to-[hsl(var(--brand-pink))] p-5">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-background/20 backdrop-blur"><Radio className="h-7 w-7" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-lg font-extrabold">Listen to Soninke Radio</p>
              <p className="text-xs text-foreground/80">Music • News • More</p>
              <p className="mt-1 text-[11px] font-semibold">{radioUrl ? (playing ? "● Listening now" : "Ready to play") : "Open music to listen"}</p>
            </div>
            <button aria-label={playing ? "Pause radio" : "Play radio"} onClick={toggleRadio} className="flex h-12 w-12 items-center justify-center rounded-full bg-foreground text-background transition hover:scale-110">
              {playing ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current" />}
            </button>
          </div>
          {radioUrl && <audio ref={audio} src={radioUrl} preload="none" onPause={() => setPlaying(false)} />}
        </div>
      </section>

      </>),
    ad1: (<>
      <div className="px-4 md:px-6 mt-6"><InFeedAdBanner index={0} screen="home" /></div>

      </>),
    movies: (<>
      <Row title="Featured Movies" items={by("movies")} onOpen={onOpen} />
      </>),
    recent: (<>
      <Row title="Recently Added" items={videos.filter((v) => v.isNew).concat(videos).slice(0, 20)} onOpen={onOpen} wide />
      </>),
    music: (<>
      <Row title="Music Videos" items={by("music")} onOpen={onOpen} wide />

      </>),
    religion: (<>
      {/* Religion */}
      {religion.length > 0 && (
        <section className="mt-8 mx-4 md:mx-6 rounded-3xl border border-border/60 bg-card/60 pb-4">
          <div className="flex items-center justify-between px-4 pt-4">
            <div>
              <h2 className="text-lg font-bold flex items-center gap-2"><Moon className="h-5 w-5 text-primary" /> Islamic Content</h2>
              <p className="text-xs text-muted-foreground">Quran • Lectures • Education • Nasheeds</p>
            </div>
            <button onClick={() => navigate("/religion")} className="text-xs font-semibold text-primary">See all</button>
          </div>
          <div className="-mx-0"><Row title="" items={religion} onOpen={onOpen} wide /></div>
        </section>
      )}

      </>),
    ad2: (<>
      <div className="px-4 md:px-6 mt-6"><InFeedAdBanner index={1} screen="home" /></div>
      </>),
    culture: (<>
      <Row title="Culture & Heritage" items={by("culture")} onOpen={onOpen} />
      </>),
    kids: (<>
      <Row title="Kids" items={by("kids")} onOpen={onOpen} />

      </>),
  };

  return (
    <div className="min-h-screen bg-background pb-28 modern-pattern">
      {/* Header */}
      <header className="sticky top-0 z-40 flex items-center justify-between px-4 py-3 md:px-6">
        <button onClick={() => navigate("/")} className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[hsl(var(--brand-sky))] to-[hsl(var(--brand-pink))] font-black text-primary-foreground shadow-[var(--shadow-glow)]">S</span>
          <span className="text-left leading-tight">
            <span className="block text-lg font-extrabold tracking-tight">SONI <span className="text-accent">TV</span></span>
            <span className="block text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Soninke Streaming</span>
          </span>
        </button>
        <div className="flex items-center gap-1">
          {[{ i: Search, p: "/search", l: "Search" }, { i: Bell, p: "/notifications", l: "Notifications" }, { i: User, p: "/profile", l: "Profile" }].map(({ i: I, p, l }) => (
            <button key={p} aria-label={l} onClick={() => navigate(p)} className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary/60 transition hover:bg-secondary">
              <I className="h-5 w-5" />
            </button>
          ))}
        </div>
      </header>

      {/* Hero */}
      <section className="px-3 md:px-6">
        <div className="relative overflow-hidden rounded-3xl aspect-[4/5] sm:aspect-[16/9] md:aspect-[21/9] max-h-[560px] ring-1 ring-border/40 shadow-2xl">
          <img key={slide?.id ?? "d"} src={slide?.image_url || heroImg} alt="Soninke culture" className="absolute inset-0 h-full w-full object-cover animate-fade-in" />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-background/70 to-transparent" />
          <div className="absolute bottom-0 left-0 p-5 md:p-10 max-w-xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-primary">Culture • Education • Entertainment</p>
            <h1 className="mt-2 text-3xl md:text-5xl font-black leading-tight">{slide?.title || "WELCOME TO SONI TV"}</h1>
            <p className="mt-2 text-sm md:text-base text-foreground/80">{slide?.subtitle || "Your Culture, Your Stories."}</p>
            <div className="mt-5 flex gap-3">
              <button onClick={() => navigate("/soni-live/watch")} className="flex items-center gap-2 rounded-full bg-gradient-to-r from-[hsl(var(--brand-pink))] to-[hsl(var(--brand-electric))] px-5 py-3 text-sm font-bold text-accent-foreground shadow-lg transition hover:scale-105">
                <Play className="h-4 w-4 fill-current" /> Watch Live
              </button>
              <button onClick={() => (slide?.link_url ? go(slide.link_url) : navigate("/search"))} className="flex items-center gap-2 rounded-full border border-border bg-background/40 px-5 py-3 text-sm font-bold backdrop-blur transition hover:bg-background/60">
                <Compass className="h-4 w-4" /> {slide?.button_label || "Explore"}
              </button>
            </div>
          </div>
          {slides.length > 1 && (
            <div className="absolute bottom-4 right-4 flex gap-1.5">
              {slides.map((s, idx) => (
                <button key={s.id} aria-label={`Slide ${idx + 1}`} onClick={() => setSi(idx)} className={cn("h-1.5 rounded-full transition-all", idx === si ? "w-6 bg-accent" : "w-1.5 bg-foreground/40")} />
              ))}
            </div>
          )}
        </div>
      </section>

      {displayOrder(layout).map((c) => { const cs = custom.find((x) => customKey(x) === c.id); return cs ? <div key={c.id}><CustomSectionView s={cs} go={go} /></div> : null; }).filter(Boolean).length >= 0 && displayOrder(layout).map((c) => { const cs = custom.find((x) => customKey(x) === c.id); if (cs) return <div key={c.id}><CustomSectionView s={cs} go={go} /></div>; return sectionEls[c.id] ? <div key={c.id}>{sectionEls[c.id]}</div> : null; })}

      <footer className="mt-10 px-4 text-center text-xs text-muted-foreground">
        <p className="font-semibold text-foreground">SONI TV – Your Culture, Your Stories.</p>
        <p className="mt-1">Powered by SG GROUP</p>
      </footer>
    </div>
  );
}
