import { Play } from "lucide-react";
import { Program } from "@/lib/soniLive";

export const ProgramCard = ({ p, onPlay }: { p: Program; onPlay: (p: Program) => void }) => (
  <button onClick={() => onPlay(p)} className="text-left rounded-xl overflow-hidden bg-card border border-border hover:border-primary transition-colors group">
    <div className="relative aspect-video bg-muted">
      {p.thumbnail_url && <img src={p.thumbnail_url} alt={p.title} loading="lazy" className="w-full h-full object-cover" />}
      <span className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-background/40">
        <Play className="w-10 h-10 text-foreground" />
      </span>
      <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-background/80 text-[10px] text-foreground">{p.duration_minutes} min</span>
    </div>
    <div className="p-3">
      <p className="text-[10px] font-bold uppercase tracking-wider text-accent">{p.category}</p>
      <p className="font-semibold text-sm text-foreground truncate">{p.title}</p>
    </div>
  </button>
);
