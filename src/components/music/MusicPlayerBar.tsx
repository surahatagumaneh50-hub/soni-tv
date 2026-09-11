import { useState } from "react";
import {
  Play, Pause, SkipBack, SkipForward, X, Heart, Shuffle, Repeat, Repeat1,
  ChevronDown, ListMusic, Volume2, Timer, Gauge, Share2,
} from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useMusicPlayer, formatTime } from "@/hooks/useMusicPlayer";
import { useFavorites } from "@/hooks/useFavorites";
import { toast } from "sonner";

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

export function MusicPlayerBar() {
  const {
    current, queue, index, isPlaying, progress, duration, volume, shuffle, repeat,
    rate, fullscreen, backgroundNotice, toggle, next, prev, seek, setVolume, setShuffle, cycleRepeat,
    setRate, setFullscreen, stop, playQueue,
  } = useMusicPlayer();

  const { isFavorite, addToFavorites, removeFromFavorites } = useFavorites();
  const [showQueue, setShowQueue] = useState(false);
  const [sleepMin, setSleepMin] = useState<number | null>(null);

  const favId = current ? `yt-${current.id}` : "";
  const liked = current ? isFavorite(favId) : false;

  const toggleLike = async () => {
    if (!current) return;
    if (liked) {
      await removeFromFavorites(favId);
      toast.success("Removed from favorites");
    } else {
      const { error } = await addToFavorites({
        video_id: favId,
        video_title: current.title,
        video_thumbnail: current.thumbnail,
        video_duration: current.duration || undefined,
      });
      toast[error ? "error" : "success"](error ? "Sign in to save favorites" : "Added to favorites");
    }
  };

  const startSleep = (min: number) => {
    setSleepMin(min);
    window.setTimeout(() => {
      stop();
      setSleepMin(null);
      toast.info("Sleep timer ended playback");
    }, min * 60 * 1000);
    toast.success(`Sleep timer set for ${min} min`);
  };

  const share = async () => {
    if (!current) return;
    const url = `https://www.youtube.com/watch?v=${current.id}`;
    try {
      if (navigator.share) await navigator.share({ title: current.title, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success("Link copied");
      }
    } catch { /* dismissed */ }
  };

  return (
    <>
      {/* Persistent YouTube host — sized large only in fullscreen */}
      <div
        className={cn(
          "fixed z-[95] overflow-hidden rounded-2xl transition-all duration-300",
          fullscreen && current
            ? "left-1/2 -translate-x-1/2 top-24 w-[min(92vw,26rem)] aspect-video opacity-100"
            : "w-px h-px opacity-0 pointer-events-none -left-10 -top-10"
        )}
      >
        <div id="soni-music-yt" className="w-full h-full" />
      </div>

      {/* Full screen player */}
      {current && fullscreen && (
        <div className="fixed inset-0 z-[90] bg-background animate-fade-in overflow-y-auto">
          <div
            className="absolute inset-0 bg-cover bg-center scale-110 blur-3xl opacity-30"
            style={{ backgroundImage: `url(${current.thumbnail})` }}
            aria-hidden
          />
          <div className="absolute inset-0 bg-gradient-to-b from-background/60 via-background/80 to-background" aria-hidden />

          <div className="relative flex flex-col min-h-full px-5 pt-4 pb-8 max-w-lg mx-auto">
            <div className="flex items-center justify-between">
              <Button variant="ghost" size="icon" onClick={() => setFullscreen(false)} aria-label="Minimize player">
                <ChevronDown className="h-6 w-6" />
              </Button>
              <p className="text-xs uppercase tracking-widest text-muted-foreground">Now playing</p>
              <Button variant="ghost" size="icon" onClick={share} aria-label="Share song">
                <Share2 className="h-5 w-5" />
              </Button>
            </div>

            {/* space reserved for the video host positioned above */}
            <div className="mt-4 w-[min(92vw,26rem)] max-w-full aspect-video mx-auto rounded-2xl bg-black/40 backdrop-blur-sm" />

            <div className="mt-6 text-center">
              <h2 className="text-xl font-bold text-foreground line-clamp-2">{current.title}</h2>
              <p className="text-sm text-muted-foreground mt-1">{current.artist}</p>
              {backgroundNotice && (
                <p className="mt-3 text-[11px] text-muted-foreground bg-muted/60 rounded-lg px-3 py-2">
                  {backgroundNotice}
                </p>
              )}
            </div>


            <div className="mt-6">
              <Slider
                value={[progress]}
                max={duration || 1}
                step={1}
                onValueChange={(v) => seek(v[0])}
                aria-label="Seek"
              />
              <div className="flex justify-between text-[11px] text-muted-foreground mt-1.5">
                <span>{formatTime(progress)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-center gap-5">
              <Button variant="ghost" size="icon" onClick={() => setShuffle(!shuffle)} aria-label="Shuffle"
                className={cn(shuffle && "text-primary")}>
                <Shuffle className="h-5 w-5" />
              </Button>
              <Button variant="ghost" size="icon" onClick={prev} aria-label="Previous">
                <SkipBack className="h-7 w-7" />
              </Button>
              <button
                onClick={toggle}
                aria-label={isPlaying ? "Pause" : "Play"}
                className="w-16 h-16 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg hover:scale-105 transition-transform"
              >
                {isPlaying ? <Pause className="h-7 w-7" /> : <Play className="h-7 w-7 ml-1" />}
              </button>
              <Button variant="ghost" size="icon" onClick={next} aria-label="Next">
                <SkipForward className="h-7 w-7" />
              </Button>
              <Button variant="ghost" size="icon" onClick={cycleRepeat} aria-label="Repeat"
                className={cn(repeat !== "off" && "text-primary")}>
                {repeat === "one" ? <Repeat1 className="h-5 w-5" /> : <Repeat className="h-5 w-5" />}
              </Button>
            </div>

            <div className="mt-6 flex items-center gap-3">
              <Volume2 className="h-4 w-4 text-muted-foreground shrink-0" />
              <Slider value={[volume]} max={100} step={1} onValueChange={(v) => setVolume(v[0])} aria-label="Volume" />
            </div>

            <div className="mt-6 grid grid-cols-4 gap-2">
              <Button variant="secondary" size="sm" onClick={toggleLike} className="flex-col h-auto py-2 gap-1">
                <Heart className={cn("h-4 w-4", liked && "fill-primary text-primary")} />
                <span className="text-[10px]">Favorite</span>
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setShowQueue((s) => !s)} className="flex-col h-auto py-2 gap-1">
                <ListMusic className="h-4 w-4" />
                <span className="text-[10px]">Queue</span>
              </Button>
              <Button
                variant="secondary" size="sm"
                onClick={() => setRate(SPEEDS[(SPEEDS.indexOf(rate) + 1) % SPEEDS.length])}
                className="flex-col h-auto py-2 gap-1"
              >
                <Gauge className="h-4 w-4" />
                <span className="text-[10px]">{rate}x</span>
              </Button>
              <Button
                variant="secondary" size="sm"
                onClick={() => startSleep(sleepMin ? 30 : 15)}
                className="flex-col h-auto py-2 gap-1"
              >
                <Timer className="h-4 w-4" />
                <span className="text-[10px]">{sleepMin ? `${sleepMin}m` : "Sleep"}</span>
              </Button>
            </div>

            {showQueue && (
              <div className="mt-5 rounded-2xl border border-border bg-card/70 backdrop-blur-md p-3">
                <p className="text-xs font-semibold text-muted-foreground mb-2">Up next</p>
                <div className="space-y-1 max-h-64 overflow-y-auto">
                  {queue.map((t, i) => (
                    <button
                      key={t.id + i}
                      onClick={() => playQueue(queue, i)}
                      className={cn(
                        "w-full flex items-center gap-3 p-2 rounded-xl text-left hover:bg-muted/60 transition-colors",
                        i === index && "bg-muted"
                      )}
                    >
                      <img src={t.thumbnail} alt="" loading="lazy" className="w-10 h-10 rounded-lg object-cover" />
                      <span className="text-xs line-clamp-2 flex-1">{t.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mini player */}
      {current && !fullscreen && (
        <div className="fixed left-0 right-0 bottom-[4.5rem] z-[80] px-3 animate-fade-in">
          <div
            className="mx-auto max-w-2xl flex items-center gap-3 rounded-2xl border border-border/60 bg-card/80 backdrop-blur-xl shadow-2xl p-2 cursor-pointer"
            onClick={() => setFullscreen(true)}
          >
            <img src={current.thumbnail} alt="" className="w-11 h-11 rounded-xl object-cover shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold truncate">{current.title}</p>
              <p className="text-[11px] text-muted-foreground truncate">{current.artist}</p>
              <div className="mt-1 h-0.5 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full bg-primary transition-all"
                  style={{ width: `${duration ? (progress / duration) * 100 : 0}%` }}
                />
              </div>
            </div>
            <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={toggleLike} aria-label="Favorite">
                <Heart className={cn("h-4 w-4", liked && "fill-primary text-primary")} />
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={prev} aria-label="Previous">
                <SkipBack className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" className="h-9 w-9" onClick={toggle} aria-label={isPlaying ? "Pause" : "Play"}>
                {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={next} aria-label="Next">
                <SkipForward className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={stop} aria-label="Close player">
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
