import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { MessageSquare, Send, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

interface Comment {
  id: string;
  user_id: string;
  content: string;
  created_at: string;
  status: string;
  profile?: { display_name: string | null; avatar_url: string | null } | null;
}

interface VideoCommentsProps {
  videoId: string;
}

const VideoComments = ({ videoId }: VideoCommentsProps) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchComments();
  }, [videoId]);

  const fetchComments = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('comments')
      .select('*')
      .eq('video_id', videoId)
      .order('created_at', { ascending: false });

    if (!error && data) {
      // Fetch profiles for comment authors
      const userIds = [...new Set(data.map(c => c.user_id))];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, display_name, avatar_url')
        .in('id', userIds);

      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);
      setComments(data.map(c => ({
        ...c,
        status: c.status || 'pending',
        profile: profileMap.get(c.user_id) || null,
      })));
    }
    setLoading(false);
  };

  const handleSubmit = async () => {
    if (!user) {
      toast.error('Please sign in to comment');
      navigate('/auth');
      return;
    }
    if (!newComment.trim()) return;
    if (newComment.trim().length > 500) {
      toast.error('Comment must be under 500 characters');
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.from('comments').insert({
      user_id: user.id,
      video_id: videoId,
      content: newComment.trim(),
      status: 'pending',
    });

    if (error) {
      toast.error('Failed to post comment');
    } else {
      toast.success('Comment submitted for review');
      setNewComment('');
      fetchComments();
    }
    setSubmitting(false);
  };

  const handleDelete = async (commentId: string) => {
    const { error } = await supabase
      .from('comments')
      .update({ status: 'deleted' })
      .eq('id', commentId)
      .eq('user_id', user?.id || '');

    if (!error) {
      toast.success('Comment deleted');
      fetchComments();
    }
  };

  return (
    <div className="px-4 py-5 space-y-4">
      <h3 className="font-semibold text-foreground flex items-center gap-2">
        <MessageSquare className="w-5 h-5" />
        Comments ({comments.filter(c => c.status === 'approved').length})
      </h3>

      {/* Comment Input */}
      <div className="space-y-2">
        <Textarea
          placeholder={user ? "Write a comment..." : "Sign in to comment"}
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          disabled={!user}
          className="bg-muted/50 border-border resize-none"
          rows={3}
          maxLength={500}
        />
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">
            {newComment.length}/500
          </span>
          <Button
            size="sm"
            onClick={handleSubmit}
            disabled={!newComment.trim() || submitting}
          >
            <Send className="w-4 h-4 mr-1" />
            {submitting ? 'Posting...' : 'Post'}
          </Button>
        </div>
      </div>

      {/* Comments List */}
      {loading ? (
        <p className="text-sm text-muted-foreground">Loading comments...</p>
      ) : comments.filter(c => c.status === 'approved' || c.user_id === user?.id).length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">
          No comments yet. Be the first to comment!
        </p>
      ) : (
        <div className="space-y-3">
          {comments
            .filter(c => c.status === 'approved' || c.user_id === user?.id)
            .map((comment) => (
              <div key={comment.id} className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                  <span className="text-primary text-sm font-bold">
                    {comment.profile?.display_name?.[0]?.toUpperCase() || 'U'}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-foreground">
                      {comment.profile?.display_name || 'User'}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(comment.created_at).toLocaleDateString()}
                    </span>
                    {comment.status === 'pending' && comment.user_id === user?.id && (
                      <span className="text-xs bg-amber-500/20 text-amber-500 px-1.5 py-0.5 rounded">
                        Pending review
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-foreground mt-0.5">{comment.content}</p>
                </div>
                {comment.user_id === user?.id && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                    onClick={() => handleDelete(comment.id)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                )}
              </div>
            ))}
        </div>
      )}
    </div>
  );
};

export default VideoComments;
