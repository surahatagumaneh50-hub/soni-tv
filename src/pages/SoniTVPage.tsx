import { useState, useEffect } from "react";
import { Header } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { supabase } from "@/integrations/supabase/client";
import { Radio, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";

interface SoniTVData {
  stream_url: string;
  title: string;
  description: string;
  is_live: boolean;
  thumbnail_url: string;
}

// Helper to extract YouTube video ID
const getYouTubeId = (url: string): string | null => {
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=|live\/)([^#&?]*).*/;
  const match = url.match(regExp);
  return match && match[2].length === 11 ? match[2] : null;
};

const SoniTVPage = () => {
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
      .channel('soni_tv_watch')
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

  const youtubeId = soniTV?.stream_url ? getYouTubeId(soniTV.stream_url) : null;

  return (
    <div className="min-h-screen bg-background">
      {/* Back button overlay */}
      <div className="absolute top-4 left-4 z-50">
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={() => navigate(-1)}
          className="bg-background/80 backdrop-blur-sm"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : !soniTV || !soniTV.is_live ? (
        <div className="flex flex-col items-center justify-center min-h-screen px-4 text-center">
          <Radio className="w-20 h-20 text-muted-foreground mb-4" />
          <h2 className="text-2xl font-bold text-foreground">Soni TV Offline</h2>
          <p className="text-muted-foreground mt-2">Soni TV is currently offline. Check back later!</p>
          <Button onClick={() => navigate('/')} className="mt-6">
            Go Home
          </Button>
        </div>
      ) : (
        <div className="min-h-screen flex flex-col">
          {/* Video Player */}
          <div className="relative w-full aspect-video bg-black">
            {youtubeId ? (
              <iframe
                src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&rel=0`}
                title={soniTV.title}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <video
                src={soniTV.stream_url}
                className="w-full h-full"
                controls
                autoPlay
                playsInline
              />
            )}

            {/* Live badge */}
            <div className="absolute top-4 right-4">
              <span className="px-3 py-1.5 bg-destructive text-destructive-foreground text-sm font-bold rounded-lg animate-pulse flex items-center gap-2">
                <Radio className="w-4 h-4" />
                LIVE
              </span>
            </div>
          </div>

          {/* Info */}
          <div className="p-4 flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2 py-1 bg-primary text-primary-foreground text-xs font-bold rounded">
                SONI TV
              </span>
            </div>
            <h1 className="text-xl font-bold text-foreground">{soniTV.title}</h1>
            {soniTV.description && (
              <p className="text-muted-foreground mt-2">{soniTV.description}</p>
            )}
          </div>
        </div>
      )}

      <BottomNav />
    </div>
  );
};

export default SoniTVPage;
