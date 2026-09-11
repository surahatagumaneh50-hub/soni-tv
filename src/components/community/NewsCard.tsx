import { useState } from 'react';
import { Heart, Share2, MapPin, Eye, AlertCircle, Flag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';
import ReportDialog from './ReportDialog';

interface NewsCardProps {
  news: {
    id: string;
    title: string;
    content: string;
    summary?: string;
    image_url?: string;
    video_url?: string;
    category?: string;
    is_breaking?: boolean;
    is_featured?: boolean;
    like_count: number;
    view_count: number;
    created_at: string;
    locations?: { country: string; city?: string; diaspora_group?: string } | null;
  };
}

const NewsCard = ({ news }: NewsCardProps) => {
  const { user } = useAuth();
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(news.like_count || 0);
  const [reportOpen, setReportOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const handleLike = async () => {
    if (!user) {
      toast.error('Please sign in to like');
      return;
    }

    try {
      if (liked) {
        await supabase
          .from('content_likes')
          .delete()
          .eq('content_type', 'news')
          .eq('content_id', news.id)
          .eq('user_id', user.id);
        setLikeCount(prev => prev - 1);
      } else {
        await supabase
          .from('content_likes')
          .insert({
            content_type: 'news',
            content_id: news.id,
            user_id: user.id
          });
        setLikeCount(prev => prev + 1);
      }
      setLiked(!liked);
    } catch (error) {
      toast.error('Failed to update like');
    }
  };

  const handleShare = async () => {
    try {
      await navigator.share({
        title: news.title,
        text: news.summary || news.content.substring(0, 100),
        url: window.location.href
      });
    } catch {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied to clipboard');
    }
  };

  const location = news.locations;
  const locationText = location 
    ? location.city 
      ? `${location.city}, ${location.country}` 
      : location.country
    : null;

  return (
    <>
      <Card className={`overflow-hidden ${news.is_breaking ? 'border-red-500 border-2' : ''}`}>
        {news.image_url && (
          <div className="relative h-48 overflow-hidden">
            <img 
              src={news.image_url} 
              alt={news.title}
              className="w-full h-full object-cover"
            />
            {news.is_breaking && (
              <Badge className="absolute top-2 left-2 bg-red-500 animate-pulse">
                <AlertCircle className="w-3 h-3 mr-1" />
                Breaking News
              </Badge>
            )}
          </div>
        )}
        
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-2">
            {news.category && (
              <Badge variant="outline" className="text-xs">
                {news.category}
              </Badge>
            )}
            {news.is_featured && !news.is_breaking && (
              <Badge variant="secondary" className="text-xs">Featured</Badge>
            )}
          </div>
          
          <h3 className="font-bold text-lg leading-tight mb-2">{news.title}</h3>
          
          <p className={`text-muted-foreground text-sm ${expanded ? '' : 'line-clamp-3'}`}>
            {news.summary || news.content}
          </p>
          
          {(news.content.length > 150) && (
            <Button
              variant="link"
              size="sm"
              onClick={() => setExpanded(!expanded)}
              className="p-0 h-auto mt-1"
            >
              {expanded ? 'Show less' : 'Read more'}
            </Button>
          )}
          
          <div className="flex flex-wrap items-center gap-3 mt-3 text-xs text-muted-foreground">
            {locationText && (
              <span className="flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {locationText}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Eye className="w-3 h-3" />
              {news.view_count} views
            </span>
            <span>{formatDistanceToNow(new Date(news.created_at), { addSuffix: true })}</span>
          </div>
          
          <div className="flex items-center justify-between mt-4 pt-3 border-t">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLike}
                className={liked ? 'text-red-500' : ''}
              >
                <Heart className={`w-4 h-4 mr-1 ${liked ? 'fill-current' : ''}`} />
                {likeCount}
              </Button>
              <Button variant="ghost" size="sm" onClick={handleShare}>
                <Share2 className="w-4 h-4 mr-1" />
                Share
              </Button>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setReportOpen(true)}>
              <Flag className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      <ReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        contentType="news"
        contentId={news.id}
      />
    </>
  );
};

export default NewsCard;
