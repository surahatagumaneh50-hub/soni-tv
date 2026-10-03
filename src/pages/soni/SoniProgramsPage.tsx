import { useMemo, useState } from "react";
import { Tv, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SoniShell, useTvAds } from "@/components/soni/SoniShell";
import { ProgramCard } from "@/components/soni/ProgramCard";
import { ProgramPlayerDialog } from "@/components/soni/ProgramPlayerDialog";
import { HlsPlayer } from "@/components/soni/HlsPlayer";
import { useProgramsAndSchedule } from "@/hooks/useSoniLive";
import { Program, PROGRAM_CATEGORIES } from "@/lib/soniLive";

type QueueItem = { kind: "program" | "ad"; title: string; url: string; poster?: string };

const SoniProgramsPage = () => {
  const { programs, loading } = useProgramsAndSchedule();
  const ads = useTvAds();
  const [cat, setCat] = useState("All");
  const [playing, setPlaying] = useState<Program | null>(null);
  const [tvIndex, setTvIndex] = useState<number | null>(null);
  const list = cat === "All" ? programs : programs.filter((p) => p.category === cat);

  // Continuous TV mode: programs in order, a video ad after every 2 programs.
  const queue = useMemo<QueueItem[]>(() => {
    const videoAds = ads.filter((a) => a.ad_type === "video" && a.video_url);
    const out: QueueItem[] = [];
    programs.filter((p) => p.video_url).forEach((p, i) => {
      out.push({ kind: "program", title: p.title, url: p.video_url, poster: p.thumbnail_url });
      if (videoAds.length && (i + 1) % 2 === 0) {
        const ad = videoAds[(i / 2) % videoAds.length | 0];
        out.push({ kind: "ad", title: ad.title, url: ad.video_url });
      }
    });
    return out;
  }, [programs, ads]);

  const advance = () => setTvIndex((i) => (i === null ? null : (i + 1) % queue.length));
  const item = tvIndex !== null ? queue[tvIndex] : null;

  return (
    <SoniShell title="Programs">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h1 className="text-2xl font-bold text-foreground">Programs</h1>
        <Button onClick={() => setTvIndex(0)} disabled={!queue.length}><Tv className="w-4 h-4 mr-2" />TV Mode</Button>
      </div>

      {item && (
        <div className="mb-6">
          <div className="relative aspect-video rounded-2xl overflow-hidden border border-border">
            <HlsPlayer key={tvIndex} src={item.url} poster={item.poster} className="w-full h-full" onEnded={advance} onFatalError={advance} />
            <button onClick={() => setTvIndex(null)} aria-label="Close TV mode" className="absolute top-3 right-3 w-9 h-9 rounded-full bg-background/70 flex items-center justify-center"><X className="w-4 h-4 text-foreground" /></button>
          </div>
          <p className="mt-2 text-sm text-foreground">{item.kind === "ad" ? "Advertisement" : "Now playing"}: <b>{item.title}</b>
            <span className="text-muted-foreground"> · Next: {queue[(tvIndex! + 1) % queue.length]?.title}</span></p>
          <p className="text-xs text-muted-foreground mt-1">TV Mode plays recorded programs one after another in this browser. A true 24/7 channel comes from your broadcast source sent to Cloudflare Stream.</p>
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto pb-3">
        {["All", ...PROGRAM_CATEGORIES].map((c) => (
          <button key={c} onClick={() => setCat(c)} className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap border ${cat === c ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground"}`}>{c}</button>
        ))}
      </div>
      {loading ? <p className="text-muted-foreground">Loading…</p> : list.length ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">{list.map((p) => <ProgramCard key={p.id} p={p} onPlay={setPlaying} />)}</div>
      ) : <p className="text-muted-foreground">No programs in this category yet.</p>}
      <ProgramPlayerDialog program={playing} onClose={() => setPlaying(null)} />
    </SoniShell>
  );
};
export default SoniProgramsPage;
