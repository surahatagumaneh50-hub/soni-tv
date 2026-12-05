import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Play, Heart, Share2, Download, Clock, Eye, Minimize2, SkipForward, SkipBack, ListVideo, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useWatchHistory } from "@/hooks/useWatchHistory";
import { useFavorites } from "@/hooks/useFavorites";
import { useAuth } from "@/hooks/useAuth";
import { useMiniPlayer } from "@/hooks/useMiniPlayer";
import { usePlayQueue } from "@/hooks/usePlayQueue";
import { toast } from "sonner";
import VideoComments from "@/components/VideoComments";
import { ChannelFollowBar } from "@/components/channel/ChannelFollowBar";
import { useTheme } from "@/hooks/useTheme";
import { YouTubeLayout } from "@/components/youtube/YouTubeLayout";
import { YouTubeWatchView } from "@/components/youtube/YouTubeWatchView";

interface Video {
  id: string;
  title: string;
  thumbnail_url: string | null;
  duration: string | null;
  view_count: number | null;
  category: string;
  description: string | null;
  video_url: string | null;
  created_at: string;
  channel_id?: string | null;
}

const getYouTubeVideoId = (url: string): string | null => {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
    /youtube\.com\/shorts\/([^&\n?#]+)/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
};

const isYouTubeUrl = (url: string): boolean => {
  return url.includes('youtube.com') || url.includes('youtu.be');
};

const WatchPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { design } = useTheme();
  const [video, setVideo] = useState<Video | null>(null);
  const [loading, setLoading] = useState(true);
  const [relatedVideos, setRelatedVideos] = useState<Video[]>([]);
  const { addToHistory } = useWatchHistory();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { playVideo, minimize, currentVideo, isMinimized, expand } = useMiniPlayer();
  const queue = usePlayQueue();
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const queueRef = useRef(queue);
  queueRef.current = queue;

  // Keep the queue pointer aligned with whatever video is open
  useEffect(() => {
    if (id?.startsWith('yt-')) queue.syncToVideoId(id.replace('yt-', ''));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Auto-advance when the embedded YouTube player finishes a video
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!/youtube(-nocookie)?\.com$/.test(new URL(event.origin).hostname.replace(/^www\./, ''))) return;
      try {
        const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (data?.event === 'onStateChange' && data?.info === 0) {
          if (queueRef.current.next) queueRef.current.playNext();
        }
      } catch {
        /* ignore non-JSON messages */
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const registerYouTubeListener = () => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(JSON.stringify({ event: 'listening' }), '*');
    win.postMessage(
      JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onStateChange'] }),
      '*',
    );
  };


  useEffect(() => {
    const fetchVideo = async () => {
      if (!id) return;

      if (id.startsWith('yt-')) {
        const ytVideoId = id.replace('yt-', '');
        const { data } = await supabase
          .from('youtube_videos')
          .select('*')
          .eq('youtube_video_id', ytVideoId)
          .maybeSingle();

        if (data) {
          const v: Video = {
            id: data.id,
            title: data.title,
            thumbnail_url: data.thumbnail_url,
            duration: data.duration,
            view_count: data.youtube_view_count ? Number(data.youtube_view_count) : 0,
            category: data.category,
            description: data.description,
            video_url: `https://www.youtube.com/watch?v=${data.youtube_video_id}`,
            created_at: data.created_at,
          };
          setVideo(v);

          // Register with mini player
          playVideo({
            id: `yt-${data.youtube_video_id}`,
            title: data.title,
            thumbnail_url: data.thumbnail_url,
            video_url: `https://www.youtube.com/watch?v=${data.youtube_video_id}`,
            duration: data.duration,
            isYouTube: true,
            youtubeId: data.youtube_video_id,
          });

          const { data: related } = await supabase
            .from('youtube_videos')
            .select('*')
            .eq('category', data.category)
            .eq('status', 'approved')
            .neq('youtube_video_id', ytVideoId)
            .limit(6);

          if (related) {
            setRelatedVideos(related.map((r: any) => ({
              id: `yt-${r.youtube_video_id}`,
              title: r.title,
              thumbnail_url: r.thumbnail_url,
              duration: r.duration,
              view_count: r.youtube_view_count ? Number(r.youtube_view_count) : 0,
              category: r.category,
              description: r.description,
              video_url: `https://www.youtube.com/watch?v=${r.youtube_video_id}`,
              created_at: r.created_at,
            })));
          }

          addToHistory({
            video_id: `yt-${data.youtube_video_id}`,
            video_title: data.title,
            video_thumbnail: data.thumbnail_url || undefined,
            video_duration: data.duration || undefined,
          });
        } else {
          // Not imported into the library (e.g. from global YouTube search) — play directly
          const params = new URLSearchParams(window.location.search);
          const title = params.get('title') || 'YouTube Video';
          const thumb = params.get('thumb') || `https://img.youtube.com/vi/${ytVideoId}/hqdefault.jpg`;
          const v: any = {
            id: ytVideoId,
            title,
            thumbnail_url: thumb,
            duration: null,
            view_count: 0,
            category: 'youtube',
            description: '',
            video_url: `https://www.youtube.com/watch?v=${ytVideoId}`,
            created_at: new Date().toISOString(),
          };
          setVideo(v);
          playVideo({
            id: `yt-${ytVideoId}`,
            title,
            thumbnail_url: thumb,
            video_url: `https://www.youtube.com/watch?v=${ytVideoId}`,
            duration: undefined,
            isYouTube: true,
            youtubeId: ytVideoId,
          });
          addToHistory({
            video_id: `yt-${ytVideoId}`,
            video_title: title,
            video_thumbnail: thumb,
          });
        }
        setLoading(false);
        return;
      }

      const { data } = await supabase
        .from('videos')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      setVideo(data);
      setLoading(false);

      if (data) {
        const youtubeId = data.video_url && isYouTubeUrl(data.video_url)
          ? getYouTubeVideoId(data.video_url)
          : null;
        const thumbnail = data.thumbnail_url ||
          (youtubeId ? `https://img.youtube.com/vi/${youtubeId}/mqdefault.jpg` : undefined);

        // Register with mini player
        playVideo({
          id: data.id,
          title: data.title,
          thumbnail_url: thumbnail,
          video_url: data.video_url,
          duration: data.duration,
          isYouTube: data.video_url ? isYouTubeUrl(data.video_url) : false,
          youtubeId,
        });

        const { data: related } = await supabase
          .from('videos')
          .select('*')
          .eq('category', data.category)
          .eq('status', 'published')
          .neq('id', id)
          .limit(6);

        setRelatedVideos(related || []);

        await supabase
          .from('videos')
          .update({ view_count: (data.view_count || 0) + 1 })
          .eq('id', id);

        addToHistory({
          video_id: data.id,
          video_title: data.title,
          video_thumbnail: thumbnail,
          video_duration: data.duration || undefined,
        });
      }
    };

    // If returning from mini player, just expand
    if (currentVideo && isMinimized && currentVideo.id === id) {
      expand();
      setLoading(false);
      return;
    }

    fetchVideo();
  }, [id]);

  const handleMinimize = () => {
    minimize();
    navigate(-1);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (!video) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <h2 className="text-xl font-bold text-foreground mb-2">Video not found</h2>
        <p className="text-muted-foreground mb-4">This video doesn't exist or has been removed</p>
        <Button onClick={() => navigate(-1)}>Go Back</Button>
      </div>
    );
  }

  const videoUrl = video.video_url || '';
  const isYouTube = isYouTubeUrl(videoUrl);
  const youtubeId = isYouTube ? getYouTubeVideoId(videoUrl) : null;

  if (design === "youtube") {
    return (
      <YouTubeLayout>
        <YouTubeWatchView
          video={video}
          relatedVideos={relatedVideos}
          routeId={id || video.id}
          onMinimize={handleMinimize}
          iframeRef={iframeRef}
          registerYouTubeListener={registerYouTubeListener}
        />
      </YouTubeLayout>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-8">
      <div className="max-w-6xl mx-auto">
      {/* Video Player Area */}
      <div className="relative aspect-video bg-black md:rounded-xl md:mt-4 md:overflow-hidden">
        {/* Back button */}
        <button
          onClick={() => navigate(-1)}
          className="absolute top-4 left-4 z-10 w-10 h-10 rounded-full bg-background/50 backdrop-blur-sm flex items-center justify-center hover:bg-background/70 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>

        {/* Minimize button */}
        <button
          onClick={handleMinimize}
          className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-background/50 backdrop-blur-sm flex items-center justify-center hover:bg-background/70 transition-colors"
          title="Minimize"
        >
          <Minimize2 className="w-5 h-5 text-foreground" />
        </button>

        {isYouTube && youtubeId ? (
          <iframe
            ref={iframeRef}
            key={youtubeId}
            src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&rel=0&modestbranding=1&enablejsapi=1`}
            title={video.title}
            className="w-full h-full"
            frameBorder="0"
            onLoad={registerYouTubeListener}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        ) : videoUrl ? (
          <video
            src={videoUrl}
            poster={video.thumbnail_url || undefined}
            className="w-full h-full object-contain"
            controls
            autoPlay
            controlsList="nodownload"
            playsInline
            preload="metadata"
            onEnded={() => queue.next && queue.playNext()}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <div className="text-center text-muted-foreground">
              <Play className="w-16 h-16 mx-auto mb-2" />
              <p>No video available</p>
            </div>
          </div>
        )}
      </div>

      {/* Video Info */}
      <div className="px-4 py-5 space-y-4 border-b border-border">
        <div>
          <h1 className="text-xl font-bold text-foreground">{video.title}</h1>
          <div className="flex items-center gap-3 mt-2 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {video.duration || 'N/A'}
            </span>
            <span className="w-1 h-1 rounded-full bg-muted-foreground" />
            <span className="flex items-center gap-1">
              <Eye className="w-3.5 h-3.5" />
              {video.view_count || 0} views
            </span>
          </div>
        </div>

        {video.channel_id && <ChannelFollowBar channelId={video.channel_id} />}

        {video.description && (
          <p className="text-sm text-muted-foreground leading-relaxed">
            {video.description}
          </p>
        )}

        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            className={`w-12 h-12 ${isFavorite(video.id) ? 'bg-primary/10 border-primary text-primary' : ''}`}
            onClick={() => {
              if (!user) {
                toast.error("Please sign in to add favorites");
                navigate("/auth");
                return;
              }
              const ytId = video.video_url && isYouTubeUrl(video.video_url)
                ? getYouTubeVideoId(video.video_url)
                : null;
              const thumb = video.thumbnail_url ||
                (ytId ? `https://img.youtube.com/vi/${ytId}/mqdefault.jpg` : undefined);

              toggleFavorite({
                video_id: video.id,
                video_title: video.title,
                video_thumbnail: thumb,
                video_duration: video.duration || undefined,
              });
              toast.success(isFavorite(video.id) ? "Removed from favorites" : "Added to favorites");
            }}
          >
            <Heart className={`w-5 h-5 ${isFavorite(video.id) ? 'fill-current' : ''}`} />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="w-12 h-12"
            onClick={() => {
              if (!user) {
                toast.error("Please sign in to download videos");
                navigate("/auth");
                return;
              }
              if (isYouTube) {
                toast.info("YouTube videos cannot be downloaded directly");
              } else if (video.video_url) {
                const link = document.createElement('a');
                link.href = video.video_url;
                link.download = `${video.title}.mp4`;
                link.target = '_blank';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                toast.success("Download started!");
              } else {
                toast.error("No video available for download");
              }
            }}
          >
            <Download className="w-5 h-5" />
          </Button>
        </div>
      </div>

      {/* Playback Queue */}
      {queue.hasQueue && (
        <div className="mt-6 mx-4 rounded-xl border border-border bg-card overflow-hidden">
          <div className="flex items-center justify-between gap-2 p-3 border-b border-border">
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <ListVideo className="w-3.5 h-3.5" /> Playing from
              </p>
              <p className="font-semibold text-sm text-foreground line-clamp-1">
                {queue.sourceTitle || 'Queue'}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {queue.currentIndex + 1} / {queue.items.length}
              </p>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <Button
                variant="outline"
                size="icon"
                disabled={queue.currentIndex <= 0}
                onClick={queue.playPrev}
                title="Previous"
              >
                <SkipBack className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                disabled={!queue.next}
                onClick={queue.playNext}
                title="Next"
              >
                <SkipForward className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={queue.clearQueue} title="Clear queue">
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {queue.items.map((item, index) => (
              <button
                key={`${item.id}-${index}`}
                onClick={() => queue.playAt(index)}
                className={`w-full flex items-center gap-3 p-2 text-left transition-colors ${
                  index === queue.currentIndex ? 'bg-primary/10' : 'hover:bg-muted/60'
                }`}
              >
                <span className="w-5 text-xs text-muted-foreground text-center flex-shrink-0">
                  {index === queue.currentIndex ? <Play className="w-3.5 h-3.5 text-primary" /> : index + 1}
                </span>
                <img
                  src={item.thumbnail || `https://img.youtube.com/vi/${item.id}/mqdefault.jpg`}
                  alt={item.title}
                  loading="lazy"
                  className="w-24 h-14 rounded-md object-cover bg-muted flex-shrink-0"
                />
                <span
                  className={`text-sm line-clamp-2 ${
                    index === queue.currentIndex ? 'text-primary font-semibold' : 'text-foreground'
                  }`}
                >
                  {item.title}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}



      {/* Comments Section */}
      {!id?.startsWith('yt-') && video.id && (
        <div className="border-b border-border">
          <VideoComments videoId={video.id} />
        </div>
      )}

      {/* Related Content */}
      {relatedVideos.length > 0 && (
        <div className="mt-6 px-4">
          <h3 className="font-semibold text-foreground mb-4">Related Videos</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
            {relatedVideos.map((related) => {
              const relatedIsYouTube = related.video_url && isYouTubeUrl(related.video_url);
              const relatedYoutubeId = relatedIsYouTube ? getYouTubeVideoId(related.video_url!) : null;
              const relatedThumbnail = related.thumbnail_url ||
                (relatedYoutubeId ? `https://img.youtube.com/vi/${relatedYoutubeId}/mqdefault.jpg` : null);

              return (
                <div
                  key={related.id}
                  onClick={() => navigate(`/watch/${related.id}`)}
                  className="rounded-xl overflow-hidden bg-card border border-border cursor-pointer hover:border-primary/50 transition-all group"
                >
                  <div className="relative aspect-video bg-muted">
                    {relatedThumbnail ? (
                      <img
                        src={relatedThumbnail}
                        alt={related.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : related.video_url ? (
                      <video
                        src={related.video_url}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        muted
                        preload="metadata"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Play className="w-8 h-8 text-muted-foreground" />
                      </div>
                    )}
                    {related.duration && (
                      <span className="absolute bottom-2 right-2 px-2 py-0.5 bg-background/80 text-foreground text-xs rounded">
                        {related.duration}
                      </span>
                    )}
                  </div>
                  <div className="p-3">
                    <h4 className="font-medium text-sm text-foreground truncate group-hover:text-primary transition-colors">
                      {related.title}
                    </h4>
                    <p className="text-xs text-muted-foreground mt-1">{related.view_count || 0} views</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      </div>
    </div>
  );
};

export default WatchPage;
