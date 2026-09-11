import { useState, useEffect } from "react";
import { X, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface AdBannerItem {
  id: string;
  image_url: string;
  link_url: string;
  alt_text: string;
}

export function AdBanner() {
  const [ads, setAds] = useState<AdBannerItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const fetchAds = async () => {
      const { data } = await supabase
        .from("ad_banners")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });

      if (data && data.length > 0) {
        setAds(data);
      }
    };

    fetchAds();
  }, []);

  // Rotate banners every 8 seconds
  useEffect(() => {
    if (ads.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % ads.length);
    }, 8000);
    return () => clearInterval(interval);
  }, [ads.length]);

  if (ads.length === 0 || dismissed) return null;

  const ad = ads[currentIndex];

  return (
    <div className="relative w-full bg-muted/80 backdrop-blur-sm border-t border-border overflow-hidden">
      <a
        href={ad.link_url}
        target="_blank"
        rel="noopener noreferrer"
        className="block w-full"
      >
        <div className="flex items-center justify-center px-8 py-1.5">
          {ad.image_url ? (
            <img
              src={ad.image_url}
              alt={ad.alt_text || "Advertisement"}
              className="h-12 w-full object-contain rounded"
            />
          ) : (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <ExternalLink className="w-3 h-3" />
              <span>{ad.alt_text || "Sponsored"}</span>
            </div>
          )}
        </div>
      </a>
      <button
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDismissed(true);
        }}
        className="absolute top-1 right-1 p-1 rounded-full bg-background/60 text-muted-foreground hover:text-foreground transition-colors"
        aria-label="Dismiss ad"
      >
        <X className="w-3 h-3" />
      </button>
      {ads.length > 1 && (
        <div className="absolute bottom-0.5 right-2 flex gap-1">
          {ads.map((_, i) => (
            <div
              key={i}
              className={`w-1 h-1 rounded-full transition-colors ${
                i === currentIndex ? "bg-primary" : "bg-muted-foreground/30"
              }`}
            />
          ))}
        </div>
      )}
      <span className="absolute bottom-0.5 left-2 text-[8px] text-muted-foreground/50 uppercase tracking-wider">
        Ad
      </span>
    </div>
  );
}
