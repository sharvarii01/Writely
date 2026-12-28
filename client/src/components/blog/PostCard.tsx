import { Link } from 'react-router-dom';
import { Heart, MessageCircle, Bookmark, Clock } from 'lucide-react';
import type { Post } from '@/types';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { formatDate, resolveImageUrl, cn } from '@/utils/helpers';

interface PostCardProps {
  post: Post;
  variant?: 'default' | 'compact';
  onToggleBookmark?: (post: Post) => void;
}

export function PostCard({ post, variant = 'default', onToggleBookmark }: PostCardProps) {
  const cover = resolveImageUrl(post.coverImage);

  if (variant === 'compact') {
    return (
      <article className="group flex gap-4 py-5 border-b border-border last:border-b-0">
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Link
              to={`/authors/${post.author?.username}`}
              className="flex items-center gap-1.5 font-medium text-foreground hover:text-primary transition-colors"
            >
              <UserAvatar src={post.author?.profileImage} name={post.author?.name} className="h-5 w-5" />
              <span className="truncate">{post.author?.name}</span>
            </Link>
            <span>·</span>
            <span>{formatDate(post.publishedAt || post.createdAt)}</span>
          </div>
          <Link to={`/posts/${post.slug}`} className="block">
            <h3 className="font-serif text-lg font-semibold leading-snug text-foreground group-hover:text-primary transition-colors line-clamp-2">
              {post.title}
            </h3>
          </Link>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            {post.category && (
              <Link
                to={`/categories/${post.category.slug}`}
                className="rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-secondary-foreground hover:bg-primary/10 hover:text-primary transition-colors"
              >
                {post.category.name}
              </Link>
            )}
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {post.readingTime} min read
            </span>
          </div>
        </div>
        {cover && (
          <Link
            to={`/posts/${post.slug}`}
            className="hidden sm:block h-20 w-28 shrink-0 overflow-hidden rounded-md bg-secondary"
          >
            <img
              src={cover}
              alt={post.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              loading="lazy"
            />
          </Link>
        )}
      </article>
    );
  }

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card transition-all duration-300 hover:border-primary/30 hover:shadow-[0_10px_30px_-15px_rgba(27,25,23,0.12)]">
      {cover ? (
        <Link to={`/posts/${post.slug}`} className="relative aspect-[16/10] w-full overflow-hidden bg-secondary">
          <img
            src={cover}
            alt={post.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            loading="lazy"
          />
        </Link>
      ) : (
        <Link
          to={`/posts/${post.slug}`}
          className="relative flex aspect-[16/10] w-full items-center justify-center bg-gradient-to-br from-secondary via-background to-secondary/70 border-b border-border"
        >
          <span className="font-serif text-4xl italic text-primary/25 select-none">W.</span>
        </Link>
      )}

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          {post.category ? (
            <Link to={`/categories/${post.category.slug}`}>
              <Badge variant="secondary" className="hover:bg-primary/10 hover:text-primary font-normal">
                {post.category.name}
              </Badge>
            </Link>
          ) : (
            <span />
          )}
          <span className="text-xs text-muted-foreground">{post.readingTime} min read</span>
        </div>

        <Link to={`/posts/${post.slug}`} className="block space-y-2 flex-1">
          <h3 className="font-serif text-xl font-semibold leading-snug tracking-tight text-foreground transition-colors group-hover:text-primary line-clamp-2">
            {post.title}
          </h3>
          <p className="text-sm leading-relaxed text-muted-foreground line-clamp-2">
            {post.excerpt}
          </p>
        </Link>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-border/70 pt-4">
          <Link
            to={`/authors/${post.author?.username}`}
            className="flex min-w-0 items-center gap-2.5 group/author"
          >
            <UserAvatar src={post.author?.profileImage} name={post.author?.name} className="h-7 w-7" />
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-foreground group-hover/author:text-primary transition-colors">
                {post.author?.name}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {formatDate(post.publishedAt || post.createdAt)}
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Heart className={cn('h-3.5 w-3.5', post.isLiked && 'fill-primary text-primary')} />
              {post.likesCount}
            </span>
            <span className="inline-flex items-center gap-1">
              <MessageCircle className="h-3.5 w-3.5" />
              {post.commentsCount}
            </span>
            {onToggleBookmark && (
              <button
                onClick={(e) => {
                  e.preventDefault();
                  onToggleBookmark(post);
                }}
                aria-label={post.isBookmarked ? 'Remove bookmark' : 'Bookmark article'}
                className="hover:text-primary transition-colors"
              >
                <Bookmark
                  className={cn('h-3.5 w-3.5', post.isBookmarked && 'fill-primary text-primary')}
                />
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
