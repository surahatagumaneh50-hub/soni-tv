import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Radio, Users, Share2, Heart, Maximize } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";

interface LiveStream {
  id: string;
  title: string;
  thumbnail_url: string | null;
  stream_url: string;
  viewer_count: number | null;
  status: string | null;
  description: string | null;
}

// Helper function to extract YouTube video ID
const getYouTubeVideoId = (url: string): string | null => {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=|live\/)([^#&?]*).*/;
  const match = url.match(regExp);
  return match && match[2].length === 11 ? match[2] : null;
};

// Check if URL is a YouTube URL
const isYouTubeUrl = (url: string): boolean => {
  return url.includes('youtube.com') || url.includes('youtu.be');
};

const LiveWatchPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [stream, setStream] = useState<LiveStream | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStream = async () => {
      if (!id) return;

      const { data } = await supabase
        .from('live_streams')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      setStream(data);
      setLoading(false);
    };

    fetchStream();
  }, [id]);

  const handleFullscreen = () => {
    if (containerRef.current) {
      if (containerRef.current.requestFullscreen) {
        containerRef.current.requestFullscreen();
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (!stream) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <h2 className="text-xl font-bold text-foreground mb-2">Stream not found</h2>
        <p className="text-muted-foreground mb-4">This stream doesn't exist or has ended</p>
        <Button onClick={() => navigate('/live')}>View Live Channels</Button>
      </div>
    );
  }

  const youtubeVideoId = stream.stream_url ? getYouTubeVideoId(stream.stream_url) : null;
  const isYouTube = stream.stream_url && isYouTubeUrl(stream.stream_url);

  return (
    <div className="min-h-screen bg-background pb-8">
      {/* Video Player Area */}
      <div ref={containerRef} className="relative aspect-video bg-black">
        {isYouTube && youtubeVideoId ? (
          <iframe
            src={`https://www.youtube.com/embed/${youtubeVideoId}?autoplay=1&rel=0`}
            title={stream.title}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : stream.stream_url ? (
          <video
            ref={videoRef}
            src={stream.stream_url}
            poster={stream.thumbnail_url || ''}
            className="w-full h-full object-contain"
            autoPlay
            controls
          />
        ) : (
          <img
            src={stream.thumbnail_url || ''}
            alt={stream.title}
            className="w-full h-full object-cover"
          />
        )}

        {/* Back button */}
        <button
          onClick={() => navigate(-1)}
          className="absolute top-4 left-4 w-10 h-10 rounded-full bg-background/50 backdrop-blur-sm flex items-center justify-center hover:bg-background/70 transition-colors z-10"
        >
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>

        {/* Live indicator */}
        <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
          <span className="px-3 py-1 bg-destructive text-destructive-foreground text-sm font-bold rounded-full animate-pulse flex items-center gap-1">
            <Radio className="w-4 h-4" />
            LIVE
          </span>
          <span className="px-3 py-1 bg-background/50 backdrop-blur-sm text-foreground text-sm font-medium rounded-full flex items-center gap-1">
            <Users className="w-4 h-4" />
            {stream.viewer_count || 0}
          </span>
        </div>

        {/* Fullscreen button (only for non-YouTube) */}
        {!isYouTube && (
          <button 
            onClick={handleFullscreen}
            className="absolute bottom-4 right-4 w-10 h-10 rounded-full bg-background/50 backdrop-blur-sm flex items-center justify-center hover:bg-background/70 transition-colors z-10"
          >
            <Maximize className="w-5 h-5 text-foreground" />
          </button>
        )}
      </div>

      {/* Stream Info */}
      <div className="px-4 py-5 space-y-4 border-b border-border">
        <div>
          <h1 className="text-xl font-bold text-foreground">{stream.title}</h1>
          <div className="flex items-center gap-3 mt-2 text-sm text-muted-foreground">
            <span className="flex items-center gap-1 text-destructive font-medium">
              <Radio className="w-3.5 h-3.5" />
              Live Now
            </span>
            <span className="w-1 h-1 rounded-full bg-muted-foreground" />
            <span className="flex items-center gap-1">
              <Users className="w-3.5 h-3.5" />
              {stream.viewer_count || 0} watching
            </span>
          </div>
        </div>

        {stream.description && (
          <p className="text-sm text-muted-foreground leading-relaxed">
            {stream.description}
          </p>
        )}

        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" className="w-12 h-12">
            <Heart className="w-5 h-5" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default LiveWatchPage;
