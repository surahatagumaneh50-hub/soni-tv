import { useState } from 'react';
import { Heart, Share2, MapPin, Calendar, Pin, Flag, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { format } from 'date-fns';
import ReportDialog from './ReportDialog';

const typeIcons: Record<string, string> = {
  wedding: '💒',
  naming_ceremony: '👶',
  funeral: '🕯️',
  fundraiser: '💰',
  community_meeting: '🤝',
  mosque_announcement: '🕌',
  other: '📢'
};

const typeLabels: Record<string, string> = {
  wedding: 'Wedding',
  naming_ceremony: 'Naming Ceremony',
  funeral: 'Funeral',
  fundraiser: 'Fundraiser',
  community_meeting: 'Community Meeting',
  mosque_announcement: 'Mosque Announcement',
  other: 'Announcement'
};

interface AnnouncementCardProps {
  announcement: {
    id: string;
    title: string;
    description: string;
    announcement_type: string;
    event_date?: string;
    image_url?: string;
    is_pinned?: boolean;
    is_sponsored?: boolean;
    like_count: number;
    locations?: { country: string; city?: string; diaspora_group?: string } | null;
  };
}

const AnnouncementCard = ({ announcement }: AnnouncementCardProps) => {
  const { user } = useAuth();
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(announcement.like_count || 0);
  const [reportOpen, setReportOpen] = useState(false);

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
          .eq('content_type', 'announcement')
          .eq('content_id', announcement.id)
          .eq('user_id', user.id);
        setLikeCount(prev => prev - 1);
      } else {
        await supabase
          .from('content_likes')
          .insert({
            content_type: 'announcement',
            content_id: announcement.id,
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
        title: announcement.title,
        text: announcement.description,
        url: window.location.href
      });
    } catch {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied to clipboard');
    }
  };

  const location = announcement.locations;
  const locationText = location 
    ? location.city 
      ? `${location.city}, ${location.country}` 
      : location.country
    : null;

  return (
    <>
      <Card className={`overflow-hidden ${announcement.is_pinned ? 'border-primary border-2' : ''}`}>
        {announcement.image_url && (
          <div className="relative h-40 overflow-hidden">
            <img 
              src={announcement.image_url} 
              alt={announcement.title}
              className="w-full h-full object-cover"
            />
            {announcement.is_sponsored && (
              <Badge className="absolute top-2 right-2 bg-amber-500">
                <Sparkles className="w-3 h-3 mr-1" />
                Sponsored
              </Badge>
            )}
          </div>
        )}
        
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-2xl">{typeIcons[announcement.announcement_type] || '📢'}</span>
                <Badge variant="secondary" className="text-xs">
                  {typeLabels[announcement.announcement_type] || 'Announcement'}
                </Badge>
                {announcement.is_pinned && (
                  <Pin className="w-4 h-4 text-primary" />
                )}
              </div>
              
              <h3 className="font-bold text-lg leading-tight mb-2">{announcement.title}</h3>
              <p className="text-muted-foreground text-sm line-clamp-3">{announcement.description}</p>
              
              <div className="flex flex-wrap items-center gap-3 mt-3 text-xs text-muted-foreground">
                {locationText && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {locationText}
                  </span>
                )}
                {announcement.event_date && (
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {format(new Date(announcement.event_date), 'PPP')}
                  </span>
                )}
              </div>
            </div>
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
        contentType="announcement"
        contentId={announcement.id}
      />
    </>
  );
};

export default AnnouncementCard;
