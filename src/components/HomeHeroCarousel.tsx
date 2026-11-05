import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Play, Search, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import heroBanner from "@/assets/hero-banner.jpg";

interface Slide { id: string; image_url: string; title: string | null; subtitle: string | null; button_label: string | null; link_url: string | null }

const fallback: Slide = { id: "default", image_url: heroBanner, title: "Your Culture, Your Stories", subtitle: "Stream movies, music, religion & community content in Soninke", button_label: "Explore", link_url: "/search" };

export function HomeHeroCarousel() {
  const navigate = useNavigate();
  const [slides, setSlides] = useState<Slide[]>([fallback]);
  const [i, setI] = useState(0);

  useEffect(() => {
    (supabase as any).from("home_hero_slides").select("*").eq("enabled", true).order("sort_order").then(({ data }: any) => {
      if (data?.length) setSlides(data);
    });
  }, []);

  useEffect(() => {
    if (slides.length < 2) return;
    const t = setInterval(() => setI((p) => (p + 1) % slides.length), 5500);
    return () => clearInterval(t);
  }, [slides.length, i]);

  const go = (url?: string | null) => {
    if (!url) return;
    if (/^https?:\/\//.test(url)) window.open(url, "_blank", "noopener");
    else navigate(url);
  };

  const s = slides[i] ?? fallback;

  return (
    <section className="relative px-3 pt-3 md:px-6">
      <div className="relative overflow-hidden rounded-3xl aspect-[4/5] sm:aspect-[16/9] md:aspect-[21/9] max-h-[560px] w-full shadow-2xl ring-1 ring-border/40">
        {slides.map((sl, idx) => (
          <img key={sl.id} src={sl.image_url} alt={sl.title || "Soninke TV"} loading={idx === 0 ? "eager" : "lazy"}
            className={`absolute inset-0 w-full h-full object-cover transition-all duration-[1200ms] ease-out ${idx === i ? "opacity-100 scale-100" : "opacity-0 scale-105"}`} />
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-background/70 via-transparent to-transparent hidden sm:block" />

        <div key={s.id} className="absolute inset-x-0 bottom-0 p-5 pb-10 md:p-10 animate-fade-up space-y-3 max-w-xl">
          <span className="inline-flex px-2.5 py-1 bg-primary text-primary-foreground text-[11px] font-bold tracking-wider rounded-full">SONI TV</span>
          {s.title && <h1 className="text-3xl md:text-5xl font-extrabold text-foreground leading-tight drop-shadow-lg">{s.title}</h1>}
          {s.subtitle && <p className="text-sm md:text-base text-muted-foreground line-clamp-2">{s.subtitle}</p>}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {s.link_url ? (
              <Button variant="hero" size="lg" className="gap-2 rounded-full" onClick={() => go(s.link_url)}>
                <Play className="w-4 h-4 fill-current" />{s.button_label || "Watch now"}
              </Button>
            ) : (
              <Button variant="hero" size="lg" className="gap-2 rounded-full" onClick={() => navigate("/search")}>
                <Search className="w-4 h-4" />Explore
              </Button>
            )}
            <Button variant="glass" size="lg" className="gap-2 rounded-full" onClick={() => navigate("/donate")}>
              <Heart className="w-4 h-4" />Donate
            </Button>
          </div>
        </div>

        {slides.length > 1 && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5">
            {slides.map((sl, idx) => (
              <button key={sl.id} aria-label={`Slide ${idx + 1}`} onClick={() => setI(idx)}
                className={`h-1.5 rounded-full transition-all ${idx === i ? "w-6 bg-primary" : "w-1.5 bg-foreground/40"}`} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
