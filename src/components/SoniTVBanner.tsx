import { Radio, Play, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

interface SoniTVData {
  stream_url: string;
  title: string;
  description: string;
  is_live: boolean;
  thumbnail_url: string;
}

// Helper to extract YouTube video ID
const getYouTubeId = (url?: string | null): string | null => {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=|live\/)([^#&?]*).*/;
  const match = url.match(regExp);
  return match && match[2].length === 11 ? match[2] : null;
};

export const SoniTVBanner = () => {
  const navigate = useNavigate();
  const [soniTV, setSoniTV] = useState<SoniTVData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSoniTV = async () => {
      const { data } = await supabase
        .from('app_settings')
        .select('value')
        .eq('key', 'soni_tv')
        .single();
      
      if (data?.value) {
        setSoniTV(data.value as unknown as SoniTVData);
      }
      setLoading(false);
    };

    fetchSoniTV();

    // Subscribe to realtime updates
    const channel = supabase
      .channel('soni_tv_updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'app_settings',
          filter: 'key=eq.soni_tv'
        },
        (payload) => {
          if (payload.new && typeof payload.new === 'object' && 'value' in payload.new) {
            setSoniTV(payload.new.value as SoniTVData);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  if (loading || !soniTV || !soniTV.is_live) return null;

  const youtubeId = getYouTubeId(soniTV.stream_url);
  const thumbnailUrl = soniTV.thumbnail_url || 
    (youtubeId ? `https://img.youtube.com/vi/${youtubeId}/maxresdefault.jpg` : '');

  return (
    <div 
      onClick={() => navigate('/soni-tv')}
      className="mx-4 mb-4 relative rounded-2xl overflow-hidden cursor-pointer group"
    >
      <div className="aspect-video relative">
        {thumbnailUrl ? (
          <img
            src={thumbnailUrl}
            alt={soniTV.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-primary to-primary/50 flex items-center justify-center">
            <Radio className="w-20 h-20 text-primary-foreground" />
          </div>
        )}
        
        {/* Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
        
        {/* Play button */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-16 h-16 rounded-full bg-primary/90 flex items-center justify-center group-hover:scale-110 transition-transform shadow-lg">
            <Play className="w-8 h-8 text-primary-foreground ml-1" fill="currentColor" />
          </div>
        </div>

        {/* Content */}
        <div className="absolute bottom-0 left-0 right-0 p-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2 py-1 bg-destructive text-destructive-foreground text-xs font-bold rounded animate-pulse flex items-center gap-1">
              <Radio className="w-3 h-3" />
              LIVE NOW
            </span>
            <span className="px-2 py-1 bg-primary text-primary-foreground text-xs font-bold rounded">
              SONI TV
            </span>
          </div>
          <h2 className="text-xl font-bold text-foreground">{soniTV.title}</h2>
          {soniTV.description && (
            <p className="text-sm text-muted-foreground mt-1 line-clamp-1">{soniTV.description}</p>
          )}
        </div>
      </div>
    </div>
  );
};
