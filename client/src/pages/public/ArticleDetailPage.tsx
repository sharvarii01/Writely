import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Heart,
  Bookmark,
  MessageCircle,
  Share2,
  Clock,
  Eye,
  Pencil,
  Trash2,
  Check,
  ArrowLeft,
} from 'lucide-react';
import { postService, bookmarkService } from '@/services/endpoints';
import type { Post } from '@/types';
import { useAuthStore } from '@/store/authStore';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { PostCard } from '@/components/blog/PostCard';
import { CommentSection } from '@/components/comments/CommentSection';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import {
  formatDate,
  resolveImageUrl,
  sanitizeHtmlForDisplay,
  getApiErrorMessage,
  cn,
} from '@/utils/helpers';
import { toast } from 'sonner';

export function ArticleDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const [post, setPost] = useState<Post | null>(null);
  const [relatedPosts, setRelatedPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError('');
    window.scrollTo(0, 0);
    postService
      .getBySlug(slug)
      .then((res) => {
        setPost(res.post);
        setRelatedPosts(res.relatedPosts);
      })
      .catch((err) => setError(getApiErrorMessage(err, 'Article not found.')))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleLike = async () => {
    if (!post) return;
    if (!user) {
      toast.error('Please sign in to like this article.');
      return;
    }
    try {
      const res = post.isLiked
        ? await postService.unlike(post._id)
        : await postService.like(post._id);
      setPost({ ...post, isLiked: res.isLiked, likesCount: res.likesCount });
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleBookmark = async () => {
    if (!post) return;
    if (!user) {
      toast.error('Please sign in to save this article.');
      return;
    }
    try {
      const res = post.isBookmarked
        ? await bookmarkService.remove(post._id)
        : await bookmarkService.add(post._id);
      setPost({
        ...post,
        isBookmarked: res.isBookmarked,
        bookmarksCount: res.bookmarksCount,
      });
      toast.success(res.message);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: post?.title, url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        toast.success('Article link copied to clipboard.');
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // User dismissed native share dialog
    }
  };

  const handleDelete = async () => {
    if (!post) return;
    setDeleting(true);
    try {
      await postService.remove(post._id);
      toast.success('Article deleted.');
      navigate('/dashboard/posts');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="container max-w-3xl py-12 space-y-6">
        <Skeleton className="h-6 w-28" />
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="aspect-[16/9] w-full rounded-xl" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="container max-w-xl py-24 text-center space-y-4">
        <h1 className="font-serif text-3xl font-semibold">Story unavailable</h1>
        <p className="text-muted-foreground">{error || 'This article may have been removed or unpublished.'}</p>
        <Button asChild variant="outline">
          <Link to="/">Return home</Link>
        </Button>
      </div>
    );
  }

  const canManage = user && (user._id === post.author?._id || user.role === 'admin');
  const cover = resolveImageUrl(post.coverImage);

  return (
    <article className="container py-10">
      <div className="mx-auto max-w-[740px]">
        <div className="mb-6 flex items-center justify-between gap-4">
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            All stories
          </Link>
          {post.status === 'draft' && (
            <Badge variant="warning">Draft Preview</Badge>
          )}
        </div>

        {/* Header */}
        <header className="space-y-5">
          {post.category && (
            <Link to={`/categories/${post.category.slug}`}>
              <Badge variant="secondary" className="hover:bg-primary/10 hover:text-primary">
                {post.category.name}
              </Badge>
            </Link>
          )}

          <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.85rem] font-semibold leading-[1.12] tracking-tight text-foreground">
            {post.title}
          </h1>

          {post.excerpt && (
            <p className="font-serif text-xl leading-relaxed text-muted-foreground">
              {post.excerpt}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 border-y border-border py-4">
            <Link
              to={`/authors/${post.author?.username}`}
              className="flex items-center gap-3 group"
            >
              <UserAvatar src={post.author?.profileImage} name={post.author?.name} className="h-11 w-11" />
              <div>
                <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                  {post.author?.name}
                </p>
                <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                  <span>{formatDate(post.publishedAt || post.createdAt)}</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {post.readingTime} min read
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Eye className="h-3 w-3" />
                    {post.viewsCount}
                  </span>
                </p>
              </div>
            </Link>

            <div className="flex items-center gap-1.5">
              {canManage && (
                <>
                  <Button variant="ghost" size="sm" asChild className="gap-1.5">
                    <Link to={`/edit/${post._id}`}>
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Link>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteOpen(true)}
                    className="gap-1.5 text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <div className="flex items-center gap-5">
              <button
                onClick={handleLike}
                className={cn(
                  'inline-flex items-center gap-1.5 transition-colors hover:text-primary',
                  post.isLiked && 'text-primary font-medium'
                )}
              >
                <Heart className={cn('h-5 w-5', post.isLiked && 'fill-primary')} />
                <span>{post.likesCount}</span>
              </button>
              <a
                href="#comments"
                className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors"
              >
                <MessageCircle className="h-5 w-5" />
                <span>{post.commentsCount}</span>
              </a>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={handleBookmark} aria-label="Bookmark">
                <Bookmark
                  className={cn('h-5 w-5', post.isBookmarked && 'fill-primary text-primary')}
                />
              </Button>
              <Button variant="ghost" size="icon" onClick={handleShare} aria-label="Share">
                {copied ? <Check className="h-5 w-5 text-primary" /> : <Share2 className="h-5 w-5" />}
              </Button>
            </div>
          </div>
        </header>

        {/* Cover Image */}
        {cover && (
          <figure className="my-8 overflow-hidden rounded-xl border border-border bg-secondary">
            <img src={cover} alt={post.title} className="w-full h-auto max-h-[520px] object-cover" />
          </figure>
        )}

        {/* Article Body (Dual-sanitized HTML) */}
        <div
          className="prose prose-editorial max-w-none my-8"
          dangerouslySetInnerHTML={{ __html: sanitizeHtmlForDisplay(post.content || '') }}
        />

        {/* Tags */}
        {post.tags && post.tags.length > 0 && (
          <div className="mt-10 flex flex-wrap gap-2">
            {post.tags.map((tag) => (
              <Link
                key={tag}
                to={`/explore?tag=${encodeURIComponent(tag)}`}
                className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground hover:bg-primary/10 hover:text-primary transition-colors"
              >
                #{tag}
              </Link>
            ))}
          </div>
        )}

        {/* Bottom Engagement */}
        <div className="mt-10 flex items-center justify-between rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-3">
            <Button
              variant={post.isLiked ? 'default' : 'outline'}
              size="sm"
              onClick={handleLike}
              className="gap-2 rounded-full"
            >
              <Heart className={cn('h-4 w-4', post.isLiked && 'fill-current')} />
              {post.isLiked ? 'Liked' : 'Like'} ({post.likesCount})
            </Button>
            <Button
              variant={post.isBookmarked ? 'secondary' : 'outline'}
              size="sm"
              onClick={handleBookmark}
              className="gap-2 rounded-full"
            >
              <Bookmark className={cn('h-4 w-4', post.isBookmarked && 'fill-primary text-primary')} />
              {post.isBookmarked ? 'Saved' : 'Save'}
            </Button>
          </div>
          <Button variant="ghost" size="sm" onClick={handleShare} className="gap-1.5">
            <Share2 className="h-4 w-4" />
            Share
          </Button>
        </div>

        {/* Author Bio Card */}
        <div className="mt-8 flex flex-col sm:flex-row gap-4 rounded-xl border border-border bg-secondary/40 p-6">
          <Link to={`/authors/${post.author?.username}`} className="shrink-0">
            <UserAvatar
              src={post.author?.profileImage}
              name={post.author?.name}
              className="h-14 w-14"
            />
          </Link>
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Written by
            </p>
            <Link
              to={`/authors/${post.author?.username}`}
              className="font-serif text-xl font-semibold text-foreground hover:text-primary transition-colors"
            >
              {post.author?.name}
            </Link>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {post.author?.bio || 'Writer and contributor on Writely.'}
            </p>
          </div>
        </div>

        {/* Comments */}
        {post.status === 'published' && (
          <CommentSection
            postId={post._id}
            onCountChange={(count) => setPost((p) => (p ? { ...p, commentsCount: count } : p))}
          />
        )}
      </div>

      {/* Related Stories */}
      {relatedPosts.length > 0 && (
        <section className="mx-auto mt-16 max-w-5xl border-t border-border pt-12 space-y-6">
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold">More to read</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedPosts.map((rp) => (
              <PostCard key={rp._id} post={rp} />
            ))}
          </div>
        </section>
      )}

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete article"
        description="Are you sure you want to permanently delete this article along with its comments, likes, and bookmarks?"
        confirmLabel="Delete article"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
      />
    </article>
  );
}
