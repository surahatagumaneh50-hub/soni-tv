import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Trash2, MessageSquare } from "lucide-react";

interface Comment {
  id: string;
  user_id: string;
  content: string;
  created_at: string;
  status: string;
  profile?: { display_name: string | null; avatar_url: string | null } | null;
}
interface ShortCommentsProps {
  shortId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function ShortComments({ shortId, open, onOpenChange }: ShortCommentsProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open && shortId) fetchComments();
  }, [open, shortId]);

  const fetchComments = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("short_comments" as any)
      .select("*")
      .eq("short_id", shortId)
      .order("created_at", { ascending: false });

    if (!error && data) {
      const rows = data as any[];
      const userIds = [...new Set(rows.map((c: any) => c.user_id))];
      const { data: profiles } = userIds.length
        ? await supabase.from("profiles").select("id, display_name, avatar_url").in("id", userIds)
        : { data: [] };

      const profileMap = new Map<string, { display_name: string | null; avatar_url: string | null }>();
      (profiles || []).forEach((p) => profileMap.set(p.id, p));
      setComments(
        rows.map((c: any) => ({
          ...c,
          status: c.status || "pending",
          profile: profileMap.get(c.user_id) || null,
        }))
      );
    }
    setLoading(false);
  };

  const handleSubmit = async () => {
    if (!user) {
      toast({ title: "Sign in to comment", variant: "destructive" });
      return;
    }
    if (!newComment.trim() || newComment.trim().length > 500) return;

    setSubmitting(true);
    const { error } = await (supabase.from("short_comments" as any) as any).insert({
      user_id: user.id,
      short_id: shortId,
      content: newComment.trim(),
      status: "pending",
    });

    if (!error) {
      toast({ title: "Comment submitted for review" });
      setNewComment("");
      fetchComments();
    } else {
      toast({ title: "Failed to post comment", variant: "destructive" });
    }
    setSubmitting(false);
  };

  const handleDelete = async (commentId: string) => {
    await (supabase.from("short_comments" as any) as any)
      .update({ status: "deleted" })
      .eq("id", commentId)
      .eq("user_id", user?.id || "");
    fetchComments();
  };

  const visibleComments = comments.filter(
    (c) => c.status === "approved" || c.user_id === user?.id
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[70vh] bg-background rounded-t-2xl p-0 flex flex-col">
        <SheetHeader className="px-4 pt-4 pb-2 border-b border-border">
          <SheetTitle className="flex items-center gap-2 text-base">
            <MessageSquare className="w-5 h-5" />
            Comments ({visibleComments.filter((c) => c.status === "approved").length})
          </SheetTitle>
          <SheetDescription className="sr-only">Comments for this short video</SheetDescription>
        </SheetHeader>

        {/* Comments list */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
          {loading ? (
            <p className="text-sm text-muted-foreground text-center py-8">Loading...</p>
          ) : visibleComments.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No comments yet. Be the first!
            </p>
          ) : (
            visibleComments.map((comment) => (
              <div key={comment.id} className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                  <span className="text-primary text-sm font-bold">
                    {comment.profile?.display_name?.[0]?.toUpperCase() || "U"}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-foreground">
                      {comment.profile?.display_name || "User"}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(comment.created_at).toLocaleDateString()}
                    </span>
                    {comment.status === "pending" && comment.user_id === user?.id && (
                      <span className="text-xs bg-amber-500/20 text-amber-500 px-1.5 py-0.5 rounded">
                        Pending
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
            ))
          )}
        </div>

        {/* Input */}
        <div className="border-t border-border px-4 py-3 flex gap-2 items-end">
          <Textarea
            placeholder={user ? "Write a comment..." : "Sign in to comment"}
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            disabled={!user}
            className="bg-muted/50 border-border resize-none flex-1"
            rows={2}
            maxLength={500}
          />
          <Button size="icon" onClick={handleSubmit} disabled={!newComment.trim() || submitting}>
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
