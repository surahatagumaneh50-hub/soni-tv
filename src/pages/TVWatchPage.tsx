import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft, Loader2 } from "lucide-react";

const getYouTubeVideoId = (url: string): string | null => {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
    /youtube\.com\/shorts\/([^&\n?#]+)/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
};

const TVWatchPage = ({ live = false }: { live?: boolean }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      setLoading(true);

      if (live) {
        const { data } = await supabase.from("live_streams").select("*").eq("id", id).maybeSingle();
        if (data) {
          setTitle(data.title);
          setUrl(data.stream_url || null);
        } else setError(true);
      } else if (id.startsWith("yt-")) {
        const ytId = id.replace("yt-", "");
        const { data } = await supabase
          .from("youtube_videos")
          .select("title, youtube_video_id")
          .eq("youtube_video_id", ytId)
          .maybeSingle();
        setTitle(data?.title || "");
        setUrl(`https://www.youtube.com/watch?v=${ytId}`);
      } else {
        const { data } = await supabase.from("videos").select("*").eq("id", id).maybeSingle();
        if (data) {
          setTitle(data.title);
          setUrl(data.video_url || null);
        } else setError(true);
      }
      setLoading(false);
    };
    load();
  }, [id, live]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Backspace") navigate("/tv");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navigate]);

  const ytId = url ? getYouTubeVideoId(url) : null;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="flex items-center gap-4 px-8 py-5">
        <button
          onClick={() => navigate("/tv")}
          autoFocus
          className="flex items-center gap-2 px-5 py-3 rounded-xl bg-card border border-border text-lg focus:outline-none focus:ring-4 focus:ring-primary/60"
        >
          <ArrowLeft className="w-5 h-5" /> Back
        </button>
        <h1 className="text-2xl font-bold line-clamp-1">{title}</h1>
      </div>

      <div className="px-8 pb-10">
        <div className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden">
          {loading ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <Loader2 className="w-12 h-12 animate-spin text-primary" />
            </div>
          ) : error || !url ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-center px-6">
              <p className="text-xl font-semibold">This programme can't be played right now.</p>
              <button
                onClick={() => navigate("/tv")}
                className="px-6 py-3 rounded-xl bg-primary text-primary-foreground text-lg focus:outline-none focus:ring-4 focus:ring-primary/60"
              >
                Back to TV
              </button>
            </div>
          ) : ytId ? (
            <iframe
              src={`https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0`}
              title={title}
              allow="accelerometer; autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
              className="absolute inset-0 w-full h-full"
            />
          ) : (
            <video src={url} controls autoPlay controlsList="nodownload" className="absolute inset-0 w-full h-full" />
          )}
        </div>
      </div>
    </div>
  );
};

export default TVWatchPage;
