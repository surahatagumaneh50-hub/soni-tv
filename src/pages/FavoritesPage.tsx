import { Header } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { useAuth } from "@/hooks/useAuth";
import { useFavorites } from "@/hooks/useFavorites";
import { Heart, ArrowLeft, Trash2, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

const FavoritesPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { favorites, loading, removeFromFavorites } = useFavorites();

  const handleRemove = async (videoId: string, videoTitle: string) => {
    await removeFromFavorites(videoId);
    toast.success(`Removed "${videoTitle}" from favorites`);
  };

  const getYouTubeVideoId = (url: string): string | null => {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
      /^([a-zA-Z0-9_-]{11})$/
    ];
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) return match[1];
    }
    return null;
  };

  const getThumbnail = (thumbnail: string | null, videoId: string) => {
    if (thumbnail) return thumbnail;
    const ytId = getYouTubeVideoId(videoId);
    if (ytId) return `https://img.youtube.com/vi/${ytId}/maxresdefault.jpg`;
    return "/placeholder.svg";
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <Header />
        <main className="pt-20 px-4 flex flex-col items-center justify-center min-h-[60vh]">
          <Heart className="w-16 h-16 text-muted-foreground mb-4" />
          <h1 className="text-xl font-bold text-foreground mb-2">Sign in to see your favorites</h1>
          <p className="text-muted-foreground text-center mb-4">Save videos to watch later</p>
          <Button variant="hero" onClick={() => navigate('/auth')}>
            Sign In
          </Button>
        </main>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header />
      
      <main className="pt-20 px-4">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button 
            onClick={() => navigate(-1)}
            className="p-2 rounded-full hover:bg-muted transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-foreground">My Favorites</h1>
            <p className="text-sm text-muted-foreground">{favorites.length} videos</p>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-pulse text-primary">Loading...</div>
          </div>
        ) : favorites.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16">
            <Heart className="w-16 h-16 text-muted-foreground mb-4" />
            <h2 className="text-lg font-semibold text-foreground mb-2">No favorites yet</h2>
            <p className="text-muted-foreground text-center">
              Start adding videos to your favorites list
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {favorites.map((item) => (
              <div 
                key={item.id}
                className="flex gap-3 p-3 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors group"
              >
                <div 
                  className="relative w-32 h-20 rounded-lg overflow-hidden flex-shrink-0 cursor-pointer"
                  onClick={() => navigate(`/watch/${item.video_id}`)}
                >
                  <img 
                    src={getThumbnail(item.video_thumbnail, item.video_id)} 
                    alt={item.video_title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Play className="w-8 h-8 text-white" />
                  </div>
                  {item.video_duration && (
                    <span className="absolute bottom-1 right-1 px-1.5 py-0.5 bg-black/80 text-white text-xs rounded">
                      {item.video_duration}
                    </span>
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <h3 
                    className="font-medium text-foreground line-clamp-2 cursor-pointer hover:text-primary transition-colors"
                    onClick={() => navigate(`/watch/${item.video_id}`)}
                  >
                    {item.video_title}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Added {new Date(item.created_at).toLocaleDateString()}
                  </p>
                </div>
                
                <button
                  onClick={() => handleRemove(item.video_id, item.video_title)}
                  className="p-2 rounded-full hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors self-center"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
};

export default FavoritesPage;
