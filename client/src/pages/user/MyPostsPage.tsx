import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FileText, Pencil, Trash2, ExternalLink, Send, PenSquare } from 'lucide-react';
import { postService } from '@/services/endpoints';
import type { Post } from '@/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate, getApiErrorMessage } from '@/utils/helpers';
import { toast } from 'sonner';

interface MyPostsPageProps {
  mode: 'all' | 'drafts';
}

export function MyPostsPage({ mode }: MyPostsPageProps) {
  const navigate = useNavigate();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<Post | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadPosts = async () => {
    setLoading(true);
    try {
      const res = await postService.getMine({
        status: mode === 'drafts' ? 'draft' : undefined,
        limit: 50,
      });
      setPosts(res.posts);
    } catch {
      toast.error('Failed to load your posts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, [mode]);

  const handlePublishDraft = async (post: Post) => {
    try {
      await postService.update(post._id, { status: 'published' });
      toast.success('Article published!');
      loadPosts();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await postService.remove(deleteTarget._id);
      setPosts((prev) => prev.filter((p) => p._id !== deleteTarget._id));
      setDeleteTarget(null);
      toast.success('Article deleted.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold">
            {mode === 'drafts' ? 'Your Drafts' : 'My Posts'}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {mode === 'drafts'
              ? 'Unpublished stories waiting for final edits.'
              : 'Manage all of your published stories and drafts.'}
          </p>
        </div>
        <Button asChild size="sm" className="gap-1.5">
          <Link to="/write">
            <PenSquare className="h-4 w-4" />
            New Article
          </Link>
        </Button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={mode === 'drafts' ? 'No drafts saved' : 'No posts yet'}
          description={
            mode === 'drafts'
              ? 'Start drafting a story and save it privately until it is ready to publish.'
              : 'Write and publish your very first article on Writely.'
          }
          actionLabel="Write a story"
          onAction={() => navigate('/write')}
        />
      ) : (
        <div className="divide-y divide-border rounded-xl border border-border bg-card">
          {posts.map((post) => (
            <div
              key={post._id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={post.status === 'published' ? `/posts/${post.slug}` : `/edit/${post._id}`}
                    className="font-serif text-lg font-semibold text-foreground hover:text-primary transition-colors truncate"
                  >
                    {post.title}
                  </Link>
                  <Badge variant={post.status === 'published' ? 'success' : 'secondary'}>
                    {post.status}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {post.category?.name} · {post.readingTime} min read · Updated{' '}
                  {formatDate(post.updatedAt)} · {post.likesCount} likes · {post.commentsCount}{' '}
                  comments
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {post.status === 'draft' && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePublishDraft(post)}
                    className="gap-1.5"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Publish
                  </Button>
                )}
                {post.status === 'published' && (
                  <Button variant="ghost" size="icon" asChild title="View live article">
                    <Link to={`/posts/${post.slug}`}>
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                  </Button>
                )}
                <Button variant="ghost" size="icon" asChild title="Edit article">
                  <Link to={`/edit/${post._id}`}>
                    <Pencil className="h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setDeleteTarget(post)}
                  className="text-destructive hover:text-destructive"
                  title="Delete article"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete article"
        description={`Delete "${deleteTarget?.title}" permanently? All comments, likes, and bookmarks on this post will also be removed.`}
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
