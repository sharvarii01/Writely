import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { postService, categoryService, bookmarkService } from '@/services/endpoints';
import type { Post, Category, Pagination } from '@/types';
import { PostCard } from '@/components/blog/PostCard';
import { PaginationControls } from '@/components/common/PaginationControls';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { useDebounce } from '@/hooks/useDebounce';
import { useAuthStore } from '@/store/authStore';
import { toast } from 'sonner';

export function ExplorePage() {
  const { user } = useAuthStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const debouncedQuery = useDebounce(query, 350);
  const category = searchParams.get('category') || '';
  const tag = searchParams.get('tag') || '';
  const sort = searchParams.get('sort') || 'newest';
  const page = parseInt(searchParams.get('page') || '1', 10) || 1;

  const [posts, setPosts] = useState<Post[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [popularTags, setPopularTags] = useState<{ tag: string; count: number }[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 9, total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    categoryService.getAll().then(setCategories).catch(() => undefined);
  }, []);

  useEffect(() => {
    const next = new URLSearchParams(searchParams);
    if (debouncedQuery.trim()) next.set('q', debouncedQuery.trim());
    else next.delete('q');
    if (debouncedQuery.trim() !== (searchParams.get('q') || '')) {
      next.delete('page');
      setSearchParams(next, { replace: true });
    }
  }, [debouncedQuery]);

  useEffect(() => {
    setLoading(true);
    postService
      .search({
        q: searchParams.get('q') || undefined,
        category: category || undefined,
        tag: tag || undefined,
        sort,
        page,
        limit: 9,
      })
      .then((res) => {
        setPosts(res.posts);
        setPopularTags(res.popularTags);
        setPagination(res.pagination);
      })
      .catch(() => toast.error('Failed to search stories.'))
      .finally(() => setLoading(false));
  }, [searchParams]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const clearFilters = () => {
    setQuery('');
    setSearchParams({});
  };

  const handleToggleBookmark = async (post: Post) => {
    if (!user) {
      toast.error('Please sign in to bookmark articles.');
      return;
    }
    try {
      const res = post.isBookmarked
        ? await bookmarkService.remove(post._id)
        : await bookmarkService.add(post._id);
      setPosts((prev) =>
        prev.map((p) => (p._id === post._id ? { ...p, isBookmarked: res.isBookmarked } : p))
      );
      toast.success(res.message);
    } catch {
      toast.error('Could not update bookmark.');
    }
  };

  const hasFilters = Boolean(searchParams.get('q') || category || tag);

  return (
    <div className="container py-10 space-y-8">
      <div className="space-y-2 border-b border-border pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Explore</p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold">Discover every story</h1>
        <p className="text-sm text-muted-foreground">
          Search across titles, content, tags, and authors. Filter by topic or sort by popularity.
        </p>
      </div>

      {/* Controls */}
      <div className="space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title, keyword, tag, or author..."
              className="h-10 w-full rounded-lg border border-input bg-card pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
            />
          </div>

          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-muted-foreground shrink-0" />
            <select
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              className="h-10 rounded-lg border border-input bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/25"
              aria-label="Sort articles"
            >
              <option value="newest">Newest first</option>
              <option value="likes">Most liked</option>
              <option value="trending">Trending</option>
            </select>
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1">
                <X className="h-3.5 w-3.5" />
                Reset
              </Button>
            )}
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => updateParam('category', '')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors border ${
              !category
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-muted-foreground hover:text-foreground'
            }`}
          >
            All Topics
          </button>
          {categories.map((cat) => (
            <button
              key={cat._id}
              onClick={() => updateParam('category', cat.slug === category ? '' : cat.slug)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors border ${
                category === cat.slug
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card text-muted-foreground hover:border-primary hover:text-primary'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Tag Pills */}
        {popularTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs font-medium text-muted-foreground">Popular tags:</span>
            {popularTags.map((t) => (
              <button
                key={t.tag}
                onClick={() => updateParam('tag', t.tag === tag ? '' : t.tag)}
                className={`rounded-md px-2 py-0.5 text-xs transition-colors ${
                  tag === t.tag
                    ? 'bg-primary/15 text-primary font-medium'
                    : 'bg-secondary text-muted-foreground hover:text-foreground'
                }`}
              >
                #{t.tag}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-80 rounded-xl" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching articles"
          description="Try broadening your search terms or clearing active category and tag filters."
          actionLabel={hasFilters ? 'Clear filters' : undefined}
          onAction={hasFilters ? clearFilters : undefined}
        />
      ) : (
        <>
          <p className="text-xs text-muted-foreground">
            Showing {posts.length} of {pagination.total} article(s)
          </p>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <PostCard key={post._id} post={post} onToggleBookmark={handleToggleBookmark} />
            ))}
          </div>
          <PaginationControls
            pagination={pagination}
            onPageChange={(p) => updateParam('page', String(p))}
          />
        </>
      )}
    </div>
  );
}
