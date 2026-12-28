import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Flame, Search, Sparkles, BookOpen } from 'lucide-react';
import { postService, categoryService, bookmarkService } from '@/services/endpoints';
import type { Post, Category } from '@/types';
import { FeaturedHero } from '@/components/blog/FeaturedHero';
import { PostCard } from '@/components/blog/PostCard';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { useAuthStore } from '@/store/authStore';
import { toast } from 'sonner';

export function HomePage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [featured, setFeatured] = useState<Post[]>([]);
  const [trending, setTrending] = useState<Post[]>([]);
  const [recent, setRecent] = useState<Post[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [heroSearch, setHeroSearch] = useState('');

  useEffect(() => {
    const loadHome = async () => {
      try {
        const [featRes, trendRes, recentRes, catRes] = await Promise.all([
          postService.getFeatured(),
          postService.getTrending(5),
          postService.getAll({ page: 1, limit: 6, sort: 'newest' }),
          categoryService.getAll(),
        ]);
        setFeatured(featRes);
        setTrending(trendRes);
        setRecent(recentRes.posts);
        setTotalPages(recentRes.pagination.pages);
        setCategories(catRes);
      } catch {
        toast.error('Could not load stories right now. Ensure the backend & MongoDB are running.');
      } finally {
        setLoading(false);
      }
    };
    loadHome();
  }, []);

  const handleLoadMore = async () => {
    if (page >= totalPages) return;
    setLoadingMore(true);
    try {
      const next = page + 1;
      const res = await postService.getAll({ page: next, limit: 6, sort: 'newest' });
      setRecent((prev) => [...prev, ...res.posts]);
      setPage(next);
      setTotalPages(res.pagination.pages);
    } catch {
      toast.error('Failed to load more articles.');
    } finally {
      setLoadingMore(false);
    }
  };

  const handleToggleBookmark = async (post: Post) => {
    if (!user) {
      toast.error('Sign in to save articles to your reading list.');
      return;
    }
    try {
      const res = post.isBookmarked
        ? await bookmarkService.remove(post._id)
        : await bookmarkService.add(post._id);
      setRecent((prev) =>
        prev.map((p) => (p._id === post._id ? { ...p, isBookmarked: res.isBookmarked } : p))
      );
      toast.success(res.message);
    } catch {
      toast.error('Could not update bookmark.');
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(heroSearch.trim() ? `/explore?q=${encodeURIComponent(heroSearch.trim())}` : '/explore');
  };

  const leadPost = featured[0];
  const recommendedPosts = featured.slice(1, 4);

  return (
    <div className="container py-10 space-y-16">
      {/* Editorial Masthead */}
      <section className="mx-auto max-w-3xl text-center space-y-5 pt-4">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">
          Your Words. Your World.
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold leading-[1.08] tracking-tight text-foreground">
          Stories, ideas, and quiet essays worth slowing down for.
        </h1>
        <p className="mx-auto max-w-xl text-base sm:text-lg text-muted-foreground leading-relaxed">
          Discover independent voices across technology, design, culture, and craft—or publish
          your own story in a distraction-free studio.
        </p>
        <form onSubmit={handleSearch} className="mx-auto flex max-w-md items-center gap-2 pt-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" />
            <input
              type="search"
              value={heroSearch}
              onChange={(e) => setHeroSearch(e.target.value)}
              placeholder="Search articles, topics, or authors..."
              className="h-10 w-full rounded-full border border-border bg-card pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
            />
          </div>
          <Button type="submit" className="rounded-full px-5 h-10">
            Search
          </Button>
        </form>
      </section>

      {/* Popular Categories Bar */}
      {categories.length > 0 && (
        <section className="flex flex-wrap items-center justify-center gap-2 border-y border-border py-4">
          <span className="mr-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Topics
          </span>
          {categories.map((cat) => (
            <Link
              key={cat._id}
              to={`/categories/${cat.slug}`}
              className="rounded-full border border-border bg-card px-4 py-1.5 text-sm text-foreground/85 transition-colors hover:border-primary hover:bg-primary/5 hover:text-primary"
            >
              {cat.name}
            </Link>
          ))}
        </section>
      )}

      {/* Featured Story */}
      <section>
        {loading ? (
          <Skeleton className="h-[420px] w-full rounded-2xl" />
        ) : leadPost ? (
          <FeaturedHero post={leadPost} />
        ) : (
          <EmptyState
            icon={BookOpen}
            title="No published stories yet"
            description="Writely is ready for its very first story. Create an account and publish something thoughtful."
            actionLabel={user ? 'Write a story' : 'Get started'}
            onAction={() => navigate(user ? '/write' : '/register')}
          />
        )}
      </section>

      {/* Main Feed + Trending Sidebar */}
      {(loading || recent.length > 0) && (
        <section className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-8">
            <div className="flex items-end justify-between border-b border-border pb-3">
              <div>
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold">Latest Stories</h2>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Fresh perspectives from the Writely community
                </p>
              </div>
              <Link
                to="/explore"
                className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline underline-offset-4"
              >
                Explore all
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {loading ? (
              <div className="grid gap-6 sm:grid-cols-2">
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} className="h-80 rounded-xl" />
                ))}
              </div>
            ) : (
              <>
                <div className="grid gap-6 sm:grid-cols-2">
                  {recent.map((post) => (
                    <PostCard
                      key={post._id}
                      post={post}
                      onToggleBookmark={handleToggleBookmark}
                    />
                  ))}
                </div>
                {page < totalPages && (
                  <div className="flex justify-center pt-4">
                    <Button
                      variant="outline"
                      onClick={handleLoadMore}
                      disabled={loadingMore}
                      className="rounded-full px-7"
                    >
                      {loadingMore ? 'Loading...' : 'Load more stories'}
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Sidebar: Trending & Recommended */}
          <aside className="lg:col-span-4 space-y-10">
            <div className="rounded-xl border border-border bg-card p-6">
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                <Flame className="h-4 w-4" />
                Trending on Writely
              </div>
              {loading ? (
                <div className="space-y-4 pt-3">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-16" />
                  ))}
                </div>
              ) : (
                <div>
                  {trending.map((post) => (
                    <PostCard key={post._id} post={post} variant="compact" />
                  ))}
                </div>
              )}
            </div>

            {recommendedPosts.length > 0 && (
              <div className="rounded-xl border border-border bg-secondary/45 p-6 space-y-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                  <Sparkles className="h-4 w-4" />
                  Editor's Picks
                </div>
                <div className="divide-y divide-border/70">
                  {recommendedPosts.map((post) => (
                    <div key={post._id} className="py-3.5 first:pt-0 last:pb-0">
                      <Link
                        to={`/posts/${post.slug}`}
                        className="font-serif text-base font-semibold leading-snug text-foreground hover:text-primary transition-colors block"
                      >
                        {post.title}
                      </Link>
                      <p className="mt-1 text-xs text-muted-foreground">
                        By {post.author?.name} · {post.readingTime} min read
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Writer CTA */}
            <div className="rounded-xl bg-primary p-6 text-primary-foreground space-y-3">
              <h3 className="font-serif text-2xl font-semibold leading-tight">
                Have an idea worth sharing?
              </h3>
              <p className="text-sm text-primary-foreground/85 leading-relaxed">
                Draft in our calm TipTap editor, save privately until you're ready, and reach
                curious readers everywhere.
              </p>
              <Button
                variant="secondary"
                size="sm"
                asChild
                className="mt-2 rounded-full px-5"
              >
                <Link to={user ? '/write' : '/register'}>
                  {user ? 'Open editor' : 'Start writing free'}
                </Link>
              </Button>
            </div>
          </aside>
        </section>
      )}
    </div>
  );
}
