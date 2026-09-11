import { useEffect, useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { MessageSquare, Check, X, Flag, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

interface Comment {
  id: string;
  user_id: string;
  video_id: string;
  content: string;
  status: string;
  is_flagged: boolean;
  created_at: string;
}

const CommentModeration = () => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');

  useEffect(() => {
    fetchComments();
  }, [filter]);

  const fetchComments = async () => {
    setLoading(true);
    let query = supabase.from('comments').select('*').order('created_at', { ascending: false });
    
    if (filter !== 'all') {
      query = query.eq('status', filter);
    }

    const { data, error } = await query;

    if (error) {
      toast.error('Failed to fetch comments');
    } else {
      setComments(data || []);
    }
    setLoading(false);
  };

  const updateCommentStatus = async (commentId: string, status: string) => {
    const { error } = await supabase
      .from('comments')
      .update({ status })
      .eq('id', commentId);

    if (error) {
      toast.error('Failed to update comment');
    } else {
      toast.success(`Comment ${status}`);
      fetchComments();
    }
  };

  const deleteComment = async (commentId: string) => {
    if (!confirm('Are you sure you want to delete this comment?')) return;

    const { error } = await supabase.from('comments').delete().eq('id', commentId);

    if (error) {
      toast.error('Failed to delete comment');
    } else {
      toast.success('Comment deleted');
      fetchComments();
    }
  };

  const statusColors: Record<string, string> = {
    pending: 'bg-amber-500/20 text-amber-500',
    approved: 'bg-green-500/20 text-green-500',
    hidden: 'bg-muted text-muted-foreground',
    deleted: 'bg-destructive/20 text-destructive',
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Comment Moderation</h1>
          <p className="text-muted-foreground">Review and moderate user comments</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          {['pending', 'approved', 'hidden', 'all'].map((status) => (
            <Card 
              key={status}
              variant={filter === status ? 'gradient' : 'elevated'} 
              className="p-4 cursor-pointer"
              onClick={() => setFilter(status)}
            >
              <p className="text-sm text-muted-foreground capitalize">{status}</p>
              <p className="text-2xl font-bold text-foreground mt-1">
                {status === 'all' 
                  ? comments.length 
                  : comments.filter(c => c.status === status).length}
              </p>
            </Card>
          ))}
        </div>

        {/* Comments List */}
        <Card variant="elevated" className="overflow-hidden">
          {loading ? (
            <div className="p-8 text-center">
              <p className="text-muted-foreground">Loading comments...</p>
            </div>
          ) : comments.length > 0 ? (
            <div className="divide-y divide-border">
              {comments.map((comment) => (
                <div 
                  key={comment.id} 
                  className="p-4 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                      <span className="text-primary font-bold">U</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-foreground">User</span>
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${statusColors[comment.status]}`}>
                          {comment.status}
                        </span>
                        {comment.is_flagged && (
                          <span className="px-2 py-0.5 rounded text-xs font-medium bg-destructive/20 text-destructive flex items-center gap-1">
                            <Flag className="w-3 h-3" />
                            Flagged
                          </span>
                        )}
                      </div>
                      <p className="text-foreground">{comment.content}</p>
                      <p className="text-xs text-muted-foreground mt-2">
                        {new Date(comment.created_at).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {comment.status === 'pending' && (
                        <>
                          <Button 
                            size="sm" 
                            variant="ghost"
                            className="text-green-500"
                            onClick={() => updateCommentStatus(comment.id, 'approved')}
                          >
                            <Check className="w-4 h-4" />
                          </Button>
                          <Button 
                            size="sm" 
                            variant="ghost"
                            onClick={() => updateCommentStatus(comment.id, 'hidden')}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </>
                      )}
                      {comment.status === 'approved' && (
                        <Button 
                          size="sm" 
                          variant="ghost"
                          onClick={() => updateCommentStatus(comment.id, 'hidden')}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      )}
                      {comment.status === 'hidden' && (
                        <Button 
                          size="sm" 
                          variant="ghost"
                          className="text-green-500"
                          onClick={() => updateCommentStatus(comment.id, 'approved')}
                        >
                          <Check className="w-4 h-4" />
                        </Button>
                      )}
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        className="text-destructive"
                        onClick={() => deleteComment(comment.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center">
              <MessageSquare className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold text-foreground">No comments</h3>
              <p className="text-muted-foreground mt-1">
                {filter === 'pending' ? 'No pending comments to review' : 'No comments found'}
              </p>
            </div>
          )}
        </Card>
      </div>
    </AdminLayout>
  );
};

export default CommentModeration;
