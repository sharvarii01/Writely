import { useEffect, useState } from 'react';
import {
  Heart,
  MessageSquare,
  Reply,
  Pencil,
  Trash2,
  Flag,
  Send,
  ShieldCheck,
} from 'lucide-react';
import type { CommentItem } from '@/types';
import { commentService } from '@/services/endpoints';
import { useAuthStore } from '@/store/authStore';
import { UserAvatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { formatRelativeDate, getApiErrorMessage, cn } from '@/utils/helpers';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';

interface CommentSectionProps {
  postId: string;
  onCountChange?: (count: number) => void;
}

export function CommentSection({ postId, onCountChange }: CommentSectionProps) {
  const { user } = useAuthStore();
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadComments = async () => {
    try {
      const data = await commentService.getByPost(postId);
      setComments(data.comments);
      setTotalCount(data.totalCount);
      onCountChange?.(data.totalCount);
    } catch {
      toast.error('Failed to load comments.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComments();
  }, [postId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error('Please sign in to join the conversation.');
      return;
    }
    const content = newComment.trim();
    if (!content) return;
    setSubmitting(true);
    try {
      const res = await commentService.create(postId, content);
      setComments((prev) => [res.comment, ...prev]);
      setTotalCount(res.commentsCount);
      onCountChange?.(res.commentsCount);
      setNewComment('');
      toast.success('Comment posted.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = async (parentId: string) => {
    if (!user) {
      toast.error('Please sign in to reply.');
      return;
    }
    const content = replyText.trim();
    if (!content) return;
    try {
      const res = await commentService.reply(parentId, content);
      setReplyText('');
      setReplyingTo(null);
      setTotalCount(res.commentsCount);
      onCountChange?.(res.commentsCount);
      await loadComments();
      toast.success('Reply added.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleUpdate = async (commentId: string) => {
    const content = editText.trim();
    if (!content) return;
    try {
      await commentService.update(commentId, content);
      setEditingId(null);
      setEditText('');
      await loadComments();
      toast.success('Comment updated.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await commentService.remove(deleteTarget);
      setTotalCount(res.commentsCount);
      onCountChange?.(res.commentsCount);
      setDeleteTarget(null);
      await loadComments();
      toast.success('Comment deleted.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const handleLike = async (comment: CommentItem) => {
    if (!user) {
      toast.error('Please sign in to like comments.');
      return;
    }
    try {
      const res = comment.isLiked
        ? await commentService.unlike(comment._id)
        : await commentService.like(comment._id);
      const patch = (items: CommentItem[]): CommentItem[] =>
        items.map((item) => {
          if (item._id === comment._id) {
            return { ...item, isLiked: res.isLiked, likesCount: res.likesCount };
          }
          if (item.replies?.length) {
            return { ...item, replies: patch(item.replies) };
          }
          return item;
        });
      setComments((prev) => patch(prev));
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleReport = async (commentId: string) => {
    if (!user) {
      toast.error('Please sign in to report a comment.');
      return;
    }
    try {
      await commentService.report(commentId);
      toast.success('Comment reported for moderator review.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const renderComment = (comment: CommentItem, isReply = false) => {
    const canModify =
      user && (user._id === comment.author?._id || user.role === 'admin');
    const isEditing = editingId === comment._id;

    return (
      <div
        key={comment._id}
        className={cn('space-y-3', isReply ? 'ml-8 sm:ml-11 pt-3 border-t border-border/60' : 'py-5 border-b border-border last:border-b-0')}
      >
        <div className="flex items-start gap-3">
          <Link to={`/authors/${comment.author?.username}`}>
            <UserAvatar
              src={comment.author?.profileImage}
              name={comment.author?.name}
              className={isReply ? 'h-7 w-7' : 'h-9 w-9'}
            />
          </Link>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/authors/${comment.author?.username}`}
                className="text-sm font-medium text-foreground hover:text-primary transition-colors"
              >
                {comment.author?.name}
              </Link>
              {comment.author?.role === 'admin' && (
                <Badge variant="success" className="gap-1 py-0 text-[10px]">
                  <ShieldCheck className="h-3 w-3" />
                  Editor
                </Badge>
              )}
              <span className="text-xs text-muted-foreground">
                {formatRelativeDate(comment.createdAt)}
              </span>
            </div>

            {isEditing ? (
              <div className="mt-2 space-y-2">
                <Textarea
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  rows={3}
                  className="bg-background"
                />
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => handleUpdate(comment._id)}>
                    Save changes
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setEditingId(null);
                      setEditText('');
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
                {comment.content}
              </p>
            )}

            {!isEditing && (
              <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                <button
                  onClick={() => handleLike(comment)}
                  className={cn(
                    'inline-flex items-center gap-1 hover:text-primary transition-colors',
                    comment.isLiked && 'text-primary font-medium'
                  )}
                >
                  <Heart className={cn('h-3.5 w-3.5', comment.isLiked && 'fill-primary')} />
                  {comment.likesCount || 0}
                </button>
                {!isReply && (
                  <button
                    onClick={() => {
                      if (!user) {
                        toast.error('Please sign in to reply.');
                        return;
                      }
                      setReplyingTo(replyingTo === comment._id ? null : comment._id);
                      setReplyText('');
                    }}
                    className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
                  >
                    <Reply className="h-3.5 w-3.5" />
                    Reply
                  </button>
                )}
                {canModify && (
                  <>
                    <button
                      onClick={() => {
                        setEditingId(comment._id);
                        setEditText(comment.content);
                      }}
                      className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
                    >
                      <Pencil className="h-3 w-3" />
                      Edit
                    </button>
                    <button
                      onClick={() => setDeleteTarget(comment._id)}
                      className="inline-flex items-center gap-1 hover:text-destructive transition-colors"
                    >
                      <Trash2 className="h-3 w-3" />
                      Delete
                    </button>
                  </>
                )}
                {user && user._id !== comment.author?._id && (
                  <button
                    onClick={() => handleReport(comment._id)}
                    className="inline-flex items-center gap-1 hover:text-destructive transition-colors"
                  >
                    <Flag className="h-3 w-3" />
                    Report
                  </button>
                )}
              </div>
            )}

            {replyingTo === comment._id && (
              <div className="mt-3 space-y-2 rounded-lg border border-border bg-secondary/40 p-3">
                <Textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={`Reply to ${comment.author?.name}...`}
                  rows={2}
                  className="bg-card"
                />
                <div className="flex justify-end gap-2">
                  <Button size="sm" variant="ghost" onClick={() => setReplyingTo(null)}>
                    Cancel
                  </Button>
                  <Button size="sm" onClick={() => handleReply(comment._id)}>
                    Post Reply
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>

        {comment.replies && comment.replies.length > 0 && (
          <div className="space-y-1">{comment.replies.map((r) => renderComment(r, true))}</div>
        )}
      </div>
    );
  };

  return (
    <section id="comments" className="mt-14 border-t border-border pt-10">
      <div className="flex items-center gap-2 mb-6">
        <MessageSquare className="h-5 w-5 text-primary" />
        <h2 className="font-serif text-2xl font-semibold">
          Responses ({totalCount})
        </h2>
      </div>

      {user ? (
        <form onSubmit={handleCreate} className="mb-8 rounded-xl border border-border bg-card p-4 space-y-3">
          <div className="flex items-center gap-2.5">
            <UserAvatar src={user.profileImage} name={user.name} className="h-7 w-7" />
            <span className="text-sm font-medium">{user.name}</span>
          </div>
          <Textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Share a thoughtful response..."
            rows={3}
            className="resize-none border-0 bg-transparent px-0 focus-visible:ring-0"
          />
          <div className="flex justify-end border-t border-border pt-3">
            <Button type="submit" size="sm" disabled={submitting || !newComment.trim()} className="gap-1.5">
              <Send className="h-3.5 w-3.5" />
              {submitting ? 'Posting...' : 'Respond'}
            </Button>
          </div>
        </form>
      ) : (
        <div className="mb-8 rounded-xl border border-dashed border-border bg-card/60 p-6 text-center">
          <p className="text-sm text-muted-foreground">
            Have something to add?{' '}
            <Link to="/login" className="font-medium text-primary hover:underline">
              Sign in
            </Link>{' '}
            or{' '}
            <Link to="/register" className="font-medium text-primary hover:underline">
              create an account
            </Link>{' '}
            to join the conversation.
          </p>
        </div>
      )}

      {loading ? (
        <p className="py-8 text-center text-sm text-muted-foreground">Loading responses...</p>
      ) : comments.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          No responses yet. Be the first to share your thoughts.
        </p>
      ) : (
        <div>{comments.map((c) => renderComment(c))}</div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete comment"
        description="This action cannot be undone. Any replies attached to this comment will also be removed."
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
      />
    </section>
  );
}
