import { TvAd } from "@/lib/soniLive";

export const AdSlot = ({ ads, position }: { ads: TvAd[]; position: TvAd["position"] }) => {
  const list = ads.filter((a) => a.position === position && a.ad_type !== "fullscreen");
  if (!list.length) return null;
  return (
    <div className="max-w-7xl mx-auto px-4 py-2 space-y-2">
      {list.map((ad) => {
        const inner = ad.ad_type === "video" && ad.video_url ? (
          <video src={ad.video_url} muted autoPlay loop playsInline className="w-full max-h-48 object-cover rounded-xl" />
        ) : ad.image_url ? (
          <img src={ad.image_url} alt={ad.title} loading="lazy"
            className={ad.ad_type === "card" ? "w-full max-w-sm rounded-xl border border-border" : "w-full max-h-40 object-cover rounded-xl"} />
        ) : (
          <div className="rounded-xl border border-border bg-card px-4 py-3 text-sm font-semibold text-foreground">{ad.title}</div>
        );
        return (
          <div key={ad.id} className="relative">
            <span className="absolute top-1.5 right-1.5 z-10 px-1.5 py-0.5 rounded bg-background/80 text-[10px] text-muted-foreground">Ad</span>
            {ad.target_url ? <a href={ad.target_url} target="_blank" rel="noopener noreferrer sponsored">{inner}</a> : inner}
          </div>
        );
      })}
    </div>
  );
};
