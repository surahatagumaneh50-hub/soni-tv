import { useState } from 'react';
import { Play, Heart, Eye, MapPin } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';

interface CommunityVideoCardProps {
  video: {
    id: string;
    title: string;
    description?: string;
    video_url: string;
    thumbnail_url?: string;
    duration?: string;
    category?: string;
    is_featured?: boolean;
    like_count: number;
    view_count: number;
    locations?: { country: string; city?: string; diaspora_group?: string } | null;
  };
}

const CommunityVideoCard = ({ video }: CommunityVideoCardProps) => {
  const navigate = useNavigate();
  const location = video.locations;
  const locationText = location 
    ? location.city 
      ? `${location.city}` 
      : location.country
    : null;

  const handleClick = () => {
    navigate(`/watch/${video.id}?type=community`);
  };

  return (
    <Card 
      className="overflow-hidden cursor-pointer hover:ring-2 hover:ring-primary transition-all"
      onClick={handleClick}
    >
      <div className="relative aspect-video overflow-hidden bg-muted">
        {video.thumbnail_url ? (
          <img 
            src={video.thumbnail_url} 
            alt={video.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-primary/5">
            <Play className="w-10 h-10 text-primary" />
          </div>
        )}
        
        {video.duration && (
          <Badge className="absolute bottom-2 right-2 bg-black/80 text-white text-xs">
            {video.duration}
          </Badge>
        )}
        
        {video.is_featured && (
          <Badge className="absolute top-2 left-2 bg-primary text-xs">
            Featured
          </Badge>
        )}
        
        <div className="absolute inset-0 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity bg-black/30">
          <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center">
            <Play className="w-6 h-6 text-primary-foreground fill-current" />
          </div>
        </div>
      </div>
      
      <CardContent className="p-3">
        <h3 className="font-semibold text-sm line-clamp-2 mb-2">{video.title}</h3>
        
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Eye className="w-3 h-3" />
            {video.view_count}
          </span>
          <span className="flex items-center gap-1">
            <Heart className="w-3 h-3" />
            {video.like_count}
          </span>
          {locationText && (
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {locationText}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default CommunityVideoCard;
