import { Play, Plus, Info, Star, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { featuredVideo } from "@/data/mockContent";
import heroBanner from "@/assets/hero-banner.jpg";
import { useNavigate } from "react-router-dom";
import { useFavorites } from "@/hooks/useFavorites";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useState } from "react";

export function HeroSection() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isFavorite, toggleFavorite } = useFavorites();
  const [showInfo, setShowInfo] = useState(false);

  const isInMyList = isFavorite(featuredVideo.id);

  const handleAddToList = () => {
    if (!user) {
      toast.error("Please sign in to add to your list");
      navigate("/auth");
      return;
    }
    toggleFavorite({
      video_id: featuredVideo.id,
      video_title: featuredVideo.title,
      video_thumbnail: featuredVideo.thumbnail,
      video_duration: featuredVideo.duration,
    });
    toast.success(isInMyList ? "Removed from your list" : "Added to your list");
  };

  return (
    <>
      <section className="relative h-[65vh] min-h-[400px] max-h-[500px] overflow-hidden">
        {/* Background Image */}
        <div className="absolute inset-0">
          <img
            src={heroBanner}
            alt={featuredVideo.title}
            className="w-full h-full object-cover"
          />
          {/* Multiple gradient overlays for depth */}
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-background/80 via-transparent to-transparent" />
        </div>

        {/* Content */}
        <div className="absolute inset-0 flex flex-col justify-end p-6 pb-8">
          <div className="max-w-lg space-y-4 animate-fade-up">
            {/* Badge */}
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-primary text-primary-foreground text-xs font-bold rounded-full">
                FEATURED
              </span>
              <span className="px-3 py-1 bg-accent/20 text-accent text-xs font-bold rounded-full flex items-center gap-1">
                <Star className="w-3 h-3 fill-current" />
                {featuredVideo.rating}
              </span>
            </div>

            {/* Title */}
            <h1 className="text-3xl md:text-4xl font-extrabold text-foreground leading-tight">
              {featuredVideo.title}
            </h1>

            {/* Meta */}
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <span>{featuredVideo.year}</span>
              <span className="w-1 h-1 rounded-full bg-muted-foreground" />
              <span>{featuredVideo.duration}</span>
              <span className="w-1 h-1 rounded-full bg-muted-foreground" />
              <span>{featuredVideo.views} views</span>
            </div>

            {/* Description */}
            <p className="text-sm text-muted-foreground line-clamp-2 md:line-clamp-3">
              {featuredVideo.description}
            </p>

            {/* Actions */}
            <div className="flex items-center gap-3 pt-2">
              <Button 
                variant="hero" 
                size="lg"
                onClick={() => navigate(`/watch/${featuredVideo.id}`)}
                className="gap-2"
              >
                <Play className="w-5 h-5 fill-current" />
                Watch Now
              </Button>
              <Button 
                variant="glass" 
                size="lg" 
                className={`gap-2 ${isInMyList ? 'bg-primary/20 border-primary' : ''}`}
                onClick={handleAddToList}
              >
                {isInMyList ? (
                  <Check className="w-5 h-5" />
                ) : (
                  <Plus className="w-5 h-5" />
                )}
                {isInMyList ? 'In List' : 'My List'}
              </Button>
              <Button 
                variant="ghost" 
                size="icon" 
                className="w-12 h-12"
                onClick={() => setShowInfo(true)}
              >
                <Info className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Info Dialog */}
      <Dialog open={showInfo} onOpenChange={setShowInfo}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{featuredVideo.title}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <img 
              src={heroBanner} 
              alt={featuredVideo.title}
              className="w-full aspect-video object-cover rounded-lg"
            />
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <span>{featuredVideo.year}</span>
              <span className="w-1 h-1 rounded-full bg-muted-foreground" />
              <span>{featuredVideo.duration}</span>
              <span className="w-1 h-1 rounded-full bg-muted-foreground" />
              <span className="flex items-center gap-1">
                <Star className="w-3 h-3 fill-accent text-accent" />
                {featuredVideo.rating}
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              {featuredVideo.description}
            </p>
            <div className="flex gap-2 pt-2">
              <Button 
                className="flex-1 gap-2" 
                onClick={() => {
                  setShowInfo(false);
                  navigate(`/watch/${featuredVideo.id}`);
                }}
              >
                <Play className="w-4 h-4 fill-current" />
                Watch Now
              </Button>
              <Button 
                variant="outline" 
                className="gap-2"
                onClick={() => {
                  handleAddToList();
                }}
              >
                {isInMyList ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                {isInMyList ? 'Added' : 'Add'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
