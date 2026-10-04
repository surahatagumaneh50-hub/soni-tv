import { Header } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { Radio, Users, Tv } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

interface LiveStream {
  id: string;
  title: string;
  thumbnail_url: string | null;
  logo_url: string | null;
  stream_url: string;
  viewer_count: number | null;
  status: string | null;
  description: string | null;
}

const LivePage = () => {
  const navigate = useNavigate();
  const [liveChannels, setLiveChannels] = useState<LiveStream[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLiveStreams = async () => {
      const { data } = await supabase
        .from('live_streams')
        .select('*')
        .eq('status', 'live')
        .order('viewer_count', { ascending: false });
      
      setLiveChannels(data || []);
      setLoading(false);
    };

    fetchLiveStreams();
  }, []);

  const featuredChannel = liveChannels[0];

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header />
      
      <main className="pt-20 px-4 max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">Live TV</h1>
          <p className="text-sm text-muted-foreground">Watch live Soninke channels</p>
        </div>

        <button onClick={() => navigate('/soni-live/watch')} className="w-full mb-6 rounded-2xl border border-border bg-gradient-to-r from-primary/30 to-accent/30 p-5 text-left">
          <p className="text-xl font-black text-foreground">SONI TV <span className="text-accent">LIVE</span></p>
          <p className="text-sm text-muted-foreground">Watch the SONI TV live channel, programs and schedule</p>
        </button>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </div>
        ) : liveChannels.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Tv className="w-16 h-16 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold text-foreground">No live streams</h3>
            <p className="text-sm text-muted-foreground mt-1">Live channels will appear here when broadcasting</p>
          </div>
        ) : (
          <>
            {/* Featured Live */}
            {featuredChannel && (
              <div 
                onClick={() => navigate(`/live/${featuredChannel.id}`)}
                className="relative rounded-2xl overflow-hidden mb-6 cursor-pointer group"
              >
                <div className="aspect-video">
                  <img
                    src={featuredChannel.thumbnail_url || featuredChannel.logo_url || ''}
                    alt={featuredChannel.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
                {featuredChannel.logo_url && (
                  <img
                    src={featuredChannel.logo_url}
                    alt=""
                    className="absolute top-3 right-3 w-12 h-12 rounded-xl object-cover border-2 border-background shadow-lg"
                  />
                )}
                <div className="absolute bottom-0 left-0 right-0 p-5">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-2 py-1 bg-destructive text-destructive-foreground text-xs font-bold rounded animate-pulse flex items-center gap-1">
                      <Radio className="w-3 h-3" />
                      LIVE
                    </span>
                    <span className="px-2 py-1 bg-foreground/20 backdrop-blur-sm text-foreground text-xs font-medium rounded flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      {featuredChannel.viewer_count || 0} watching
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-foreground">{featuredChannel.title}</h2>
                </div>
              </div>
            )}

            {/* Channel Grid */}
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-semibold text-foreground">All Channels</h3>
              <span className="text-sm text-muted-foreground">{liveChannels.length} live now</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
              {liveChannels.map((channel) => (
                <div
                  key={channel.id}
                  onClick={() => navigate(`/live/${channel.id}`)}
                  className="rounded-xl overflow-hidden bg-card border border-border cursor-pointer hover:border-primary/50 transition-all group"
                >
                  <div className="relative aspect-video">
                    <img
                      src={channel.thumbnail_url || channel.logo_url || ''}
                      alt={channel.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-2 left-2">
                      <span className="px-2 py-0.5 bg-destructive text-destructive-foreground text-[10px] font-bold rounded animate-pulse">
                        LIVE
                      </span>
                    </div>
                    {channel.logo_url && (
                      <img
                        src={channel.logo_url}
                        alt=""
                        className="absolute bottom-2 left-2 w-8 h-8 rounded-lg object-cover border-2 border-background shadow"
                      />
                    )}
                  </div>
                  <div className="p-3">
                    <h4 className="font-semibold text-sm text-foreground truncate group-hover:text-primary transition-colors">
                      {channel.title}
                    </h4>
                    <p className="text-xs text-muted-foreground mt-1">{channel.viewer_count || 0} watching</p>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>

      <BottomNav />
    </div>
  );
};

export default LivePage;
