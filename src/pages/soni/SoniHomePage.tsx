import { Link } from "react-router-dom";
import { useState } from "react";
import { Radio, ListVideo } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SoniShell, useTvAds } from "@/components/soni/SoniShell";
import { NowNext } from "@/components/soni/NowNext";
import { ProgramCard } from "@/components/soni/ProgramCard";
import { AdSlot } from "@/components/soni/AdSlot";
import { ProgramPlayerDialog } from "@/components/soni/ProgramPlayerDialog";
import { useLiveSettings, useProgramsAndSchedule } from "@/hooks/useSoniLive";
import { Program } from "@/lib/soniLive";

const SoniHomePage = () => {
  const { settings } = useLiveSettings();
  const { programs, current, next, upcoming } = useProgramsAndSchedule();
  const ads = useTvAds();
  const [playing, setPlaying] = useState<Program | null>(null);
  const isLive = settings?.enabled && settings.status === "live";
  const featured = programs.filter((p) => p.is_featured);
  const latest = [...programs].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 8);

  return (
    <SoniShell>
      <section className="relative rounded-3xl overflow-hidden border border-border bg-gradient-to-br from-primary/30 via-card to-accent/30 p-6 md:p-12">
        {settings?.thumbnail_url && <img src={settings.thumbnail_url} alt="" className="absolute inset-0 w-full h-full object-cover opacity-20" />}
        <div className="relative">
          {isLive && <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-destructive text-destructive-foreground text-xs font-bold animate-pulse"><Radio className="w-3 h-3" /> LIVE NOW</span>}
          <h1 className="mt-3 text-4xl md:text-6xl font-black tracking-tight text-foreground">SONI TV <span className="text-accent">LIVE</span></h1>
          <p className="mt-2 text-lg text-muted-foreground">Watch Soninke TV Live</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild size="lg"><Link to="/soni-live/watch"><Radio className="w-4 h-4 mr-2" />WATCH LIVE</Link></Button>
            <Button asChild size="lg" variant="outline"><Link to="/soni-live/programs"><ListVideo className="w-4 h-4 mr-2" />PROGRAMS</Link></Button>
          </div>
        </div>
      </section>

      <div className="mt-6"><NowNext current={current} next={next} upcoming={upcoming} /></div>
      <div className="mt-4 -mx-4"><AdSlot ads={ads} position="below_player" /></div>

      {featured.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-bold text-foreground mb-3">Featured Programs</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">{featured.map((p) => <ProgramCard key={p.id} p={p} onPlay={setPlaying} />)}</div>
        </section>
      )}
      <section className="mt-8">
        <h2 className="text-lg font-bold text-foreground mb-3">Latest Programs</h2>
        {latest.length ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">{latest.map((p) => <ProgramCard key={p.id} p={p} onPlay={setPlaying} />)}</div>
        ) : <p className="text-sm text-muted-foreground">No programs published yet.</p>}
      </section>
      <ProgramPlayerDialog program={playing} onClose={() => setPlaying(null)} />
    </SoniShell>
  );
};
export default SoniHomePage;
