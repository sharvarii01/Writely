import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen } from 'lucide-react';
import { categoryService, postService } from '@/services/endpoints';
import type { Category, Post, Pagination } from '@/types';
import { PostCard } from '@/components/blog/PostCard';
import { PaginationControls } from '@/components/common/PaginationControls';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/ui/skeleton';

export function CategoryPage() {
  const { slug } = useParams<{ slug: string }>();
  const [category, setCategory] = useState<Category | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 9, total: 0, pages: 1 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    Promise.all([
      categoryService.getBySlug(slug),
      postService.getAll({ category: slug, page, limit: 9 }),
    ])
      .then(([cat, res]) => {
        setCategory(cat);
        setPosts(res.posts);
        setPagination(res.pagination);
      })
      .finally(() => setLoading(false));
  }, [slug, page]);

  if (loading) {
    return (
      <div className="container py-12 space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-80 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!category) {
    return (
      <div className="container py-24 text-center space-y-3">
        <h1 className="font-serif text-3xl font-semibold">Category not found</h1>
        <Link to="/explore" className="text-sm text-primary hover:underline">
          Browse all topics
        </Link>
      </div>
    );
  }

  return (
    <div className="container py-10 space-y-8">
      <div className="border-b border-border pb-6 space-y-3">
        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          All topics
        </Link>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold">{category.name}</h1>
        {category.description && (
          <p className="max-w-2xl text-muted-foreground">{category.description}</p>
        )}
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-primary">
          {category.postsCount || 0} published article(s)
        </p>
      </div>

      {posts.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={`No stories in ${category.name} yet`}
          description="Be the first writer to share an essay or guide in this topic."
        />
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <PostCard key={post._id} post={post} />
            ))}
          </div>
          <PaginationControls pagination={pagination} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
