import { Radio } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

interface LiveStream {
  id: string;
  title: string;
  thumbnail_url: string | null;
  viewer_count: number;
  stream_url: string;
}

export function LiveIndicator() {
  const navigate = useNavigate();
  const [liveStream, setLiveStream] = useState<LiveStream | null>(null);

  useEffect(() => {
    fetchLiveStream();
    
    // Subscribe to realtime updates
    const channel = supabase
      .channel('live-indicator')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'live_streams',
        },
        () => {
          fetchLiveStream();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchLiveStream = async () => {
    const { data } = await supabase
      .from('live_streams')
      .select('id, title, thumbnail_url, viewer_count, stream_url')
      .eq('status', 'live')
      .order('started_at', { ascending: false })
      .limit(1)
      .single();

    setLiveStream(data);
  };

  // Extract YouTube thumbnail if no thumbnail provided
  const getThumbnail = (stream: LiveStream) => {
    if (stream.thumbnail_url) return stream.thumbnail_url;
    
    const youtubeMatch = stream.stream_url?.match(/(?:youtube\.com\/(?:watch\?v=|live\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    if (youtubeMatch) {
      return `https://img.youtube.com/vi/${youtubeMatch[1]}/hqdefault.jpg`;
    }
    
    return null;
  };

  if (!liveStream) return null;

  const thumbnail = getThumbnail(liveStream);

  return (
    <div
      onClick={() => navigate(`/live/${liveStream.id}`)}
      className="mx-4 mt-4 p-3 rounded-xl bg-gradient-to-r from-destructive/20 via-destructive/10 to-transparent border border-destructive/30 cursor-pointer hover:border-destructive/50 transition-all group"
    >
      <div className="flex items-center gap-3">
        <div className="relative flex-shrink-0">
          <div className="w-14 h-14 rounded-lg overflow-hidden bg-muted">
            {thumbnail ? (
              <img
                src={thumbnail}
                alt={liveStream.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Radio className="w-6 h-6 text-muted-foreground" />
              </div>
            )}
          </div>
          <div className="absolute -top-1 -right-1 w-5 h-5 bg-destructive rounded-full flex items-center justify-center animate-pulse">
            <Radio className="w-3 h-3 text-destructive-foreground" />
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 bg-destructive text-destructive-foreground text-[10px] font-bold rounded animate-pulse">
              LIVE NOW
            </span>
          </div>
          <h3 className="font-semibold text-foreground mt-1 truncate group-hover:text-primary transition-colors">
            {liveStream.title}
          </h3>
          <p className="text-xs text-muted-foreground">{liveStream.viewer_count} watching</p>
        </div>
        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
          <Radio className="w-5 h-5 text-primary" />
        </div>
      </div>
    </div>
  );
}
