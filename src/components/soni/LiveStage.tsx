import { useState } from "react";
import { Radio, RefreshCw, Tv } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HlsPlayer } from "./HlsPlayer";
import { PlaylistStage } from "./PlaylistStage";
import { LiveSettings } from "@/lib/soniLive";

export const LiveStage = ({ settings }: { settings: LiveSettings | null }) => {
  const [failed, setFailed] = useState(false);
  const [key, setKey] = useState(0);
  const status = !settings || !settings.enabled ? "offline" : settings.status;
  const url = settings?.cf_playback_url || settings?.stream_url || "";

  const frame = "relative aspect-video w-full rounded-2xl overflow-hidden border border-border bg-card";

  if (status === "live" && settings?.mode === "playlist") return <PlaylistStage settings={settings} frame={frame} />;

  if (status === "live" && url && !failed) {
    return (
      <div className={frame}>
        <HlsPlayer key={key} src={url} poster={settings?.thumbnail_url} live className="w-full h-full" onFatalError={() => setFailed(true)} />
      </div>
    );
  }

  const msg = status === "live" || status === "error" || failed
    ? { t: "Unable to connect to the live broadcast.", retry: true }
    : status === "starting" ? { t: "Starting live broadcast...", retry: false }
    : { t: "Currently Offline", retry: false };

  return (
    <div className={`${frame} flex flex-col items-center justify-center text-center p-6 bg-gradient-to-br from-primary/20 via-card to-accent/20`}>
      {status === "starting" ? <Radio className="w-12 h-12 text-accent animate-pulse mb-3" /> : <Tv className="w-12 h-12 text-primary mb-3" />}
      <h2 className="text-2xl md:text-4xl font-black tracking-tight text-foreground">SONI TV <span className="text-accent">LIVE</span></h2>
      <p className="mt-2 text-muted-foreground">{msg.t}</p>
      {msg.retry && (
        <Button className="mt-4" onClick={() => { setFailed(false); setKey((k) => k + 1); }}>
          <RefreshCw className="w-4 h-4 mr-2" /> RETRY
        </Button>
      )}
    </div>
  );
};
