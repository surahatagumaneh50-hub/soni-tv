import { SoniShell, useTvAds } from "@/components/soni/SoniShell";
import { LiveStage } from "@/components/soni/LiveStage";
import { NowNext } from "@/components/soni/NowNext";
import { AdSlot } from "@/components/soni/AdSlot";
import { useLiveSettings, useProgramsAndSchedule } from "@/hooks/useSoniLive";

const SoniWatchPage = () => {
  const { settings, loading } = useLiveSettings(15000);
  const { current, next, upcoming } = useProgramsAndSchedule();
  const ads = useTvAds();
  const isLive = settings?.enabled && settings.status === "live";
  return (
    <SoniShell title="Live">
      <div className="-mx-4"><AdSlot ads={ads} position="above_player" /></div>
      {loading ? <div className="aspect-video rounded-2xl bg-card animate-pulse" /> : <LiveStage settings={settings} />}
      <div className="mt-4 flex items-start gap-3">
        {isLive && <span className="mt-1 px-2 py-0.5 rounded bg-destructive text-destructive-foreground text-xs font-bold">🔴 LIVE</span>}
        <div>
          <h1 className="text-xl font-bold text-foreground">{settings?.title || "SONI TV LIVE"}</h1>
          {settings?.description && <p className="text-sm text-muted-foreground mt-1">{settings.description}</p>}
        </div>
      </div>
      <div className="-mx-4 mt-2"><AdSlot ads={ads} position="below_player" /></div>
      <div className="mt-4"><NowNext current={current} next={next} upcoming={upcoming} /></div>
    </SoniShell>
  );
};
export default SoniWatchPage;
