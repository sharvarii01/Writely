import { Link } from 'react-router-dom';
import { ArrowUpRight, Heart, MessageCircle } from 'lucide-react';
import type { Post } from '@/types';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { formatDate, resolveImageUrl } from '@/utils/helpers';

export function FeaturedHero({ post }: { post: Post }) {
  const cover = resolveImageUrl(post.coverImage);

  return (
    <article className="group grid gap-8 lg:grid-cols-12 lg:items-center rounded-2xl border border-border bg-card overflow-hidden">
      <Link
        to={`/posts/${post.slug}`}
        className="lg:col-span-7 relative aspect-[16/10] lg:aspect-auto lg:h-full min-h-[280px] overflow-hidden bg-secondary"
      >
        {cover ? (
          <img
            src={cover}
            alt={post.title}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-secondary">
            <span className="font-serif text-7xl italic text-primary/20">Writely.</span>
          </div>
        )}
      </Link>

      <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 space-y-5">
        <div className="flex items-center gap-2.5">
          <Badge className="rounded-full font-medium px-3">Featured</Badge>
          {post.category && (
            <Link to={`/categories/${post.category.slug}`}>
              <Badge variant="outline" className="rounded-full hover:border-primary hover:text-primary">
                {post.category.name}
              </Badge>
            </Link>
          )}
        </div>

        <Link to={`/posts/${post.slug}`} className="block space-y-3">
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold leading-[1.14] tracking-tight text-foreground group-hover:text-primary transition-colors">
            {post.title}
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground line-clamp-3">
            {post.excerpt}
          </p>
        </Link>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-border">
          <Link to={`/authors/${post.author?.username}`} className="flex items-center gap-3">
            <UserAvatar src={post.author?.profileImage} name={post.author?.name} className="h-9 w-9" />
            <div>
              <p className="text-sm font-medium text-foreground hover:text-primary transition-colors">
                {post.author?.name}
              </p>
              <p className="text-xs text-muted-foreground">
                {formatDate(post.publishedAt || post.createdAt)} · {post.readingTime} min read
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Heart className="h-3.5 w-3.5" />
              {post.likesCount}
            </span>
            <span className="inline-flex items-center gap-1">
              <MessageCircle className="h-3.5 w-3.5" />
              {post.commentsCount}
            </span>
          </div>
        </div>

        <Link
          to={`/posts/${post.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline underline-offset-4"
        >
          Read full story
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}
