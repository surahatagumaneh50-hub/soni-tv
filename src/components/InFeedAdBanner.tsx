import { useState, useEffect, useRef } from "react";
import { X, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface AdBannerItem {
  id: string;
  image_url: string;
  link_url: string;
  alt_text: string;
  target_screens: string[];
}

// Shared cache across all instances
let adCache: AdBannerItem[] | null = null;
let adCacheTime = 0;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export type AdScreen = "home" | "music" | "movies" | "religion" | "community" | "education" | "histories";

export function InFeedAdBanner({ index = 0, screen }: { index?: number; screen?: AdScreen }) {
  const [ads, setAds] = useState<AdBannerItem[]>(adCache || []);
  const [dismissed, setDismissed] = useState(false);
  const [loaded, setLoaded] = useState(!!adCache);
  const impressionLogged = useRef(false);

  useEffect(() => {
    if (adCache && Date.now() - adCacheTime < CACHE_DURATION) {
      setAds(adCache);
      setLoaded(true);
      return;
    }

    const fetchAds = async () => {
      try {
        const { data } = await supabase
          .from("ad_banners")
          .select("id, image_url, link_url, alt_text, target_screens")
          .eq("is_active", true)
          .order("sort_order", { ascending: true });

        if (data && data.length > 0) {
          const mapped = data.map((d: any) => ({
            ...d,
            target_screens: Array.isArray(d.target_screens) ? d.target_screens : ["all"],
          }));
          adCache = mapped;
          adCacheTime = Date.now();
          setAds(mapped);
        }
      } catch {
        // Fail silently
      } finally {
        setLoaded(true);
      }
    };

    fetchAds();
  }, []);

  if (dismissed || !loaded) return null;

  // Filter ads by screen
  const filteredAds = screen
    ? ads.filter(a => a.target_screens.includes("all") || a.target_screens.includes(screen))
    : ads;

  // Rotate through ads based on index
  const ad = filteredAds.length > 0 ? filteredAds[index % filteredAds.length] : null;

  // Placeholder if no ads available
  if (!ad) {
    return (
      <div className="w-full rounded-xl border border-dashed border-border bg-muted/40 flex items-center justify-center py-6 my-2">
        <div className="text-center">
          <ExternalLink className="w-5 h-5 text-muted-foreground/40 mx-auto mb-1" />
          <p className="text-xs text-muted-foreground/50">Your Ad Here</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full rounded-xl overflow-hidden border border-border bg-card shadow-sm my-2">
      <a
        href={ad.link_url}
        target="_blank"
        rel="noopener noreferrer"
        className="block w-full"
        onClick={(e) => {
          if (!ad.link_url.startsWith('http://') && !ad.link_url.startsWith('https://')) {
            e.preventDefault();
          }
        }}
      >
        {ad.image_url ? (
          <img
            src={ad.image_url}
            alt={ad.alt_text || "Sponsored"}
            className="w-full h-20 sm:h-24 object-cover"
            loading="lazy"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
        ) : (
          <div className="w-full h-20 sm:h-24 flex items-center justify-center bg-muted">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <ExternalLink className="w-4 h-4" />
              <span>{ad.alt_text || "Sponsored"}</span>
            </div>
          </div>
        )}
      </a>

      <span className="absolute bottom-1.5 left-2 text-[9px] text-muted-foreground/60 uppercase tracking-wider font-medium bg-background/70 px-1.5 py-0.5 rounded">
        Sponsored
      </span>

      <button
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDismissed(true);
        }}
        className="absolute top-1.5 right-1.5 p-1 rounded-full bg-background/70 text-muted-foreground hover:text-foreground transition-colors"
        aria-label="Dismiss ad"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

/**
 * Interleaves ad banners into a list of React elements.
 * Inserts an ad after every `frequency` items.
 */
export function interleaveAds(
  items: React.ReactNode[],
  frequency: number = 4,
  startIndex: number = 0,
  screen?: AdScreen
): React.ReactNode[] {
  const result: React.ReactNode[] = [];
  let adCount = 0;

  for (let i = 0; i < items.length; i++) {
    result.push(items[i]);

    if ((i + 1) % frequency === 0 && i < items.length - 1) {
      result.push(
        <InFeedAdBanner key={`infeed-ad-${startIndex + adCount}`} index={startIndex + adCount} screen={screen} />
      );
      adCount++;
    }
  }

  return result;
}
