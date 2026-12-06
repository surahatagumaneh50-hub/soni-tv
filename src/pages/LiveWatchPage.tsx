import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Radio, Share2, Tv } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { HlsPlayer } from "@/components/soni/HlsPlayer";
import { isViewerBroadcastLive } from "@/lib/publicLive";
import { toast } from "sonner";

interface LiveStream {
  id: string;
  title: string;
  thumbnail_url: string | null;
  stream_url: string;
  status: string | null;
  description: string | null;
  owner_id: string | null;
  approval_status: string;
  last_publish_at: string | null;
}

const getYouTubeVideoId = (url: string): string | null => {
  const match = url.match(/^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=|live\/)([^#&?]*).*/);
  return match && match[2].length === 11 ? match[2] : null;
};

const LiveWatchPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [stream, setStream] = useState<LiveStream | null>(null);
  const [host, setHost] = useState("SONI TV");
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [playerKey, setPlayerKey] = useState(0);

  const fetchStream = useCallback(async () => {
    if (!id) return;
    const { data } = await supabase.from("live_streams").select("id,title,thumbnail_url,stream_url,status,description,owner_id,approval_status,last_publish_at").eq("id", id).maybeSingle();
    const next = data as LiveStream | null;
    setStream(next);
    if (next?.owner_id) {
      const { data: profiles } = await supabase.rpc("get_public_profiles", { _ids: [next.owner_id] });
      if (profiles?.[0]) setHost(profiles[0].display_name || profiles[0].username || "SONI TV creator");
    }
    setLoading(false);
  }, [id]);

  useEffect(() => {
    fetchStream();
    const timer = window.setInterval(fetchStream, 20000);
    return () => window.clearInterval(timer);
  }, [fetchStream]);

  const share = async () => {
    const data = { title: stream?.title || "SONI TV Live", text: `Watch ${stream?.title || "this broadcast"} on SONI TV`, url: window.location.href };
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(window.location.href); toast.success("Live link copied"); }
    } catch { /* Sharing was cancelled. */ }
  };

  if (loading) return <div className="flex min-h-screen items-center justify-center bg-background"><div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" /></div>;
  if (!stream) return <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4"><h2 className="mb-2 text-xl font-bold">Stream not found</h2><p className="mb-4 text-muted-foreground">This stream is private, ended, or awaiting approval.</p><Button onClick={() => navigate("/live")}>View Live TV</Button></div>;

  const isLive = isViewerBroadcastLive(stream);
  const youtubeVideoId = stream.stream_url ? getYouTubeVideoId(stream.stream_url) : null;

  return (
    <div className="min-h-screen bg-background pb-8">
      <div className="relative mx-auto aspect-video max-h-[75vh] w-full bg-background lg:max-w-7xl">
        {isLive && !failed && youtubeVideoId ? <iframe key={playerKey} src={`https://www.youtube.com/embed/${youtubeVideoId}?autoplay=1&rel=0`} title={stream.title} className="h-full w-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen /> : isLive && !failed && stream.stream_url ? <HlsPlayer key={playerKey} src={stream.stream_url} poster={stream.thumbnail_url || undefined} live className="h-full w-full" onFatalError={() => setFailed(true)} /> : <div className="flex h-full flex-col items-center justify-center p-6 text-center"><Tv className="mb-3 h-12 w-12 text-muted-foreground" /><h2 className="text-xl font-bold">{isLive ? "Unable to connect" : stream.approval_status === "pending" ? "Waiting for admin approval" : "This broadcast is offline"}</h2>{isLive && <Button className="mt-4" onClick={() => { setFailed(false); setPlayerKey((key) => key + 1); }}>Retry</Button>}</div>}
        <button onClick={() => navigate("/live")} aria-label="Back to Live TV" className="absolute left-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-background/70 backdrop-blur-sm"><ArrowLeft className="h-5 w-5" /></button>
        <span className={`absolute right-4 top-4 z-10 flex items-center gap-1 rounded-full px-3 py-1 text-sm font-bold ${isLive ? "bg-destructive text-destructive-foreground" : "bg-secondary text-secondary-foreground"}`}><Radio className="h-4 w-4" />{isLive ? "LIVE" : "OFFLINE"}</span>
      </div>
      <div className="mx-auto max-w-7xl space-y-4 px-4 py-5">
        <div><h1 className="text-xl font-bold">{stream.title}</h1><p className="mt-1 text-sm text-muted-foreground">{host} · {isLive ? "Live now" : "Not currently live"}</p></div>
        {stream.description && <p className="text-sm leading-relaxed text-muted-foreground">{stream.description}</p>}
        <Button variant="outline" onClick={share}><Share2 className="mr-2 h-4 w-4" />Share live</Button>
      </div>
    </div>
  );
};

export default LiveWatchPage;
