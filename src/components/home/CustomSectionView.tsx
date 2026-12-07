import { ExternalLink, Download, ShoppingBag, Megaphone } from "lucide-react";
import type { CustomSection, CustomItem } from "@/lib/homeLayout";

export function CustomSectionView({ s, go }: { s: CustomSection; go: (url?: string | null) => void }) {
  const items = s.items.filter((i) => i.title || i.image_url);
  if (!items.length) return null;
  const head = (
    <div className="px-4 md:px-6 mb-3">
      <h2 className="text-lg font-bold tracking-tight">{s.title}</h2>
      {s.subtitle && <p className="text-xs text-muted-foreground">{s.subtitle}</p>}
    </div>
  );
  const Img = ({ i, cls }: { i: CustomItem; cls: string }) =>
    i.image_url ? <img src={i.image_url} alt={i.title} loading="lazy" className={cls} /> : <div className={cls + " bg-gradient-to-br from-primary/40 to-accent/40"} />;

  if (s.type === "links") return (
    <section className="mt-7">{head}
      <div className="flex flex-wrap gap-2 px-4 md:px-6">
        {items.map((i) => <button key={i.id} onClick={() => go(i.url)} className="rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold hover:bg-primary hover:text-primary-foreground transition">{i.title}</button>)}
      </div>
    </section>
  );
  if (s.type === "ads") return (
    <section className="mt-7">{head}
      <div className="flex gap-3 overflow-x-auto px-4 md:px-6 pb-2 snap-x scrollbar-hide">
        {items.map((i) => (
          <button key={i.id} onClick={() => go(i.url)} className="relative snap-start shrink-0 w-[85%] md:w-[480px] overflow-hidden rounded-2xl text-left">
            <Img i={i} cls="aspect-[2/1] w-full object-cover" />
            <span className="absolute left-2 top-2 rounded bg-background/80 px-1.5 py-0.5 text-[10px] font-bold">Sponsored</span>
            {i.title && <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-background/90 to-transparent p-3"><p className="font-bold">{i.title}</p>{i.text && <p className="text-xs text-muted-foreground line-clamp-1">{i.text}</p>}</div>}
          </button>
        ))}
      </div>
    </section>
  );
  if (s.type === "announcements") return (
    <section className="mt-7">{head}
      <div className="space-y-2 px-4 md:px-6">
        {items.map((i) => (
          <button key={i.id} onClick={() => go(i.url)} disabled={!i.url} className="flex w-full items-center gap-3 rounded-2xl border border-border/60 bg-card/60 p-3 text-left">
            {i.image_url ? <Img i={i} cls="h-14 w-14 shrink-0 rounded-xl object-cover" /> : <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-accent/20"><Megaphone className="h-6 w-6 text-accent" /></span>}
            <div className="min-w-0"><p className="font-semibold line-clamp-1">{i.title}</p><p className="text-xs text-muted-foreground line-clamp-2">{i.text}</p></div>
          </button>
        ))}
      </div>
    </section>
  );
  const isShop = s.type === "shop";
  return (
    <section className="mt-7">{head}
      <div className="flex gap-3 overflow-x-auto px-4 md:px-6 pb-2 snap-x scrollbar-hide">
        {items.map((i) => (
          <div key={i.id} className="snap-start shrink-0 w-40 md:w-52 rounded-2xl border border-border/60 bg-card/60 p-2">
            <Img i={i} cls={isShop ? "aspect-square w-full rounded-xl object-cover" : "mx-auto h-20 w-20 rounded-2xl object-cover"} />
            <p className="mt-2 line-clamp-1 text-sm font-semibold">{i.title}</p>
            {i.text && <p className="text-xs text-muted-foreground line-clamp-2">{i.text}</p>}
            {isShop && i.price && <p className="mt-1 font-bold text-accent">{i.price}</p>}
            {i.url && (
              <button onClick={() => go(i.url)} className="mt-2 flex w-full items-center justify-center gap-1 rounded-full bg-primary py-1.5 text-xs font-bold text-primary-foreground">
                {isShop ? <ShoppingBag className="h-3.5 w-3.5" /> : s.type === "apps" ? <Download className="h-3.5 w-3.5" /> : <ExternalLink className="h-3.5 w-3.5" />}
                {i.button_label || (isShop ? "Buy" : "Get app")}
              </button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
