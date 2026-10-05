import { useEffect, useState } from "react";
import { db, LiveSettings, PlaylistItem, playlistPosition, youTubeId } from "@/lib/soniLive";
import { HlsPlayer } from "./HlsPlayer";
import { YouTubePlayer } from "./YouTubePlayer";

/** Looping channel: every viewer sees the same video at the same moment, and it moves on by itself. */
export const PlaylistStage = ({ settings, frame }: { settings: LiveSettings; frame: string }) => {
  const [items, setItems] = useState<PlaylistItem[] | null>(null);
  const [cur, setCur] = useState<{ index: number; offset: number; n: number } | null>(null);

  useEffect(() => {
    db.from("tv_playlist").select("*").eq("enabled", true).order("sort_order").order("created_at")
      .then(({ data }: { data: PlaylistItem[] | null }) => {
        const list = data ?? []; setItems(list);
        const p = playlistPosition(list, settings.playlist_started_at);
        setCur(p ? { ...p, n: 0 } : null);
      });
  }, [settings.playlist_started_at]);

  if (!items) return <div className={`${frame} animate-pulse`} />;
  if (!items.length || !cur) return <div className={`${frame} flex items-center justify-center text-muted-foreground`}>The playlist is empty.</div>;

  const item = items[cur.index];
  const nextItem = items[(cur.index + 1) % items.length];
  const advance = () => setCur((c) => c && { index: (c.index + 1) % items.length, offset: 0, n: c.n + 1 });
  const yt = youTubeId(item.video_url);

  return (
    <div className="space-y-2">
      <div className={frame}>
        {yt
          ? <YouTubePlayer key={`${cur.n}-${item.id}`} videoId={yt} startAt={cur.offset} onEnded={advance} className="w-full h-full" />
          : <HlsPlayer key={`${cur.n}-${item.id}`} src={item.video_url} poster={item.thumbnail_url} startAt={cur.offset} onEnded={advance} onFatalError={advance} className="w-full h-full" />}
        <span className="absolute top-3 left-3 z-10 px-2 py-0.5 rounded bg-destructive text-destructive-foreground text-xs font-bold">● LIVE</span>
      </div>
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <p className="text-foreground"><span className="font-bold text-primary">NOW:</span> {item.title}</p>
        {items.length > 1 && <p className="text-muted-foreground"><span className="font-bold text-accent">NEXT:</span> {nextItem.title}</p>}
      </div>
    </div>
  );
};
