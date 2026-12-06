import { Header } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { Radio, Tv, Video } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { isViewerBroadcastLive } from "@/lib/publicLive";

interface LiveStream {
  id: string;
  title: string;
  thumbnail_url: string | null;
  logo_url: string | null;
  stream_url: string;
  status: string | null;
  description: string | null;
  owner_id: string | null;
  approval_status: string;
  last_publish_at: string | null;
  category: string | null;
}

const LivePage = () => {
  const navigate = useNavigate();
  const [liveChannels, setLiveChannels] = useState<LiveStream[]>([]);
  const [hosts, setHosts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const fetchLiveStreams = useCallback(async () => {
    const { data } = await supabase.from("live_streams").select("id,title,thumbnail_url,logo_url,stream_url,status,description,owner_id,approval_status,last_publish_at,category").eq("status", "live").order("started_at", { ascending: false });
    const current = ((data ?? []) as LiveStream[]).filter((stream) => isViewerBroadcastLive(stream));
    setLiveChannels(current);
    const ownerIds = [...new Set(current.map((stream) => stream.owner_id).filter((id): id is string => !!id))];
    if (ownerIds.length) {
      const { data: profiles } = await supabase.rpc("get_public_profiles", { _ids: ownerIds });
      setHosts(Object.fromEntries((profiles ?? []).map((profile) => [profile.id, profile.display_name || profile.username || "SONI TV creator"])));
    } else setHosts({});
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchLiveStreams();
    const timer = window.setInterval(fetchLiveStreams, 15000);
    return () => window.clearInterval(timer);
  }, [fetchLiveStreams]);

  const featuredChannel = liveChannels[0];

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header />
      <main className="mx-auto max-w-7xl px-4 pt-20">
        <div className="mb-6 flex items-start justify-between gap-3">
          <div><h1 className="text-2xl font-bold text-foreground">Live TV</h1><p className="text-sm text-muted-foreground">Watch SONI TV and approved community broadcasts</p></div>
          <Button onClick={() => navigate("/live/studio")}><Video className="mr-2 h-4 w-4" />Go live</Button>
        </div>

        <button onClick={() => navigate("/soni-live/watch")} className="mb-6 w-full rounded-2xl border border-border bg-gradient-to-r from-primary/30 to-accent/30 p-5 text-left transition-colors hover:border-primary/50">
          <p className="text-xl font-black text-foreground">SONI TV <span className="text-accent">LIVE</span></p>
          <p className="text-sm text-muted-foreground">Watch the official SONI TV channel</p>
        </button>

        {loading ? (
          <div className="flex items-center justify-center py-20"><div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" /></div>
        ) : liveChannels.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-border bg-card px-4 py-16 text-center">
            <Tv className="mb-4 h-16 w-16 text-muted-foreground" /><h3 className="text-lg font-semibold">No community lives right now</h3><p className="mt-1 max-w-md text-sm text-muted-foreground">Start your own broadcast, or check back when a creator goes live.</p><Button className="mt-5" onClick={() => navigate("/live/studio")}><Video className="mr-2 h-4 w-4" />Open live studio</Button>
          </div>
        ) : (
          <>
            {featuredChannel && <button onClick={() => navigate(`/live/${featuredChannel.id}`)} className="group relative mb-6 block w-full overflow-hidden rounded-2xl text-left">
              <div className="aspect-video max-h-[60vh] bg-muted">{featuredChannel.thumbnail_url || featuredChannel.logo_url ? <img src={featuredChannel.thumbnail_url || featuredChannel.logo_url || ""} alt={featuredChannel.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" /> : <div className="flex h-full items-center justify-center"><Radio className="h-16 w-16 text-primary" /></div>}</div>
              <div className="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5"><span className="mb-2 flex w-fit items-center gap-1 rounded bg-destructive px-2 py-1 text-xs font-bold text-destructive-foreground"><Radio className="h-3 w-3" />LIVE</span><h2 className="text-xl font-bold">{featuredChannel.title}</h2><p className="mt-1 text-sm text-muted-foreground">{featuredChannel.owner_id ? hosts[featuredChannel.owner_id] || "SONI TV creator" : "SONI TV channel"}</p></div>
            </button>}

            <div className="mb-4 flex items-center justify-between"><h3 className="font-semibold">Live now</h3><span className="text-sm text-muted-foreground">{liveChannels.length} {liveChannels.length === 1 ? "broadcast" : "broadcasts"}</span></div>
            <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {liveChannels.map((channel) => <button key={channel.id} onClick={() => navigate(`/live/${channel.id}`)} className="group overflow-hidden rounded-xl border border-border bg-card text-left transition-all hover:border-primary/50">
                <div className="relative aspect-video bg-muted">{channel.thumbnail_url || channel.logo_url ? <img src={channel.thumbnail_url || channel.logo_url || ""} alt={channel.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" /> : <div className="flex h-full items-center justify-center"><Radio className="h-10 w-10 text-primary" /></div>}<span className="absolute left-2 top-2 rounded bg-destructive px-2 py-0.5 text-[10px] font-bold text-destructive-foreground">LIVE</span></div>
                <div className="p-3"><h4 className="truncate text-sm font-semibold group-hover:text-primary">{channel.title}</h4><p className="mt-1 truncate text-xs text-muted-foreground">{channel.owner_id ? hosts[channel.owner_id] || "SONI TV creator" : channel.category || "SONI TV channel"}</p></div>
              </button>)}
            </div>
          </>
        )}
      </main>
      <BottomNav />
    </div>
  );
};

export default LivePage;
