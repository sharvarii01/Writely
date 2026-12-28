import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bookmark } from 'lucide-react';
import { bookmarkService } from '@/services/endpoints';
import type { Post, Pagination } from '@/types';
import { PostCard } from '@/components/blog/PostCard';
import { EmptyState } from '@/components/common/EmptyState';
import { PaginationControls } from '@/components/common/PaginationControls';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';

export function BookmarksPage() {
  const navigate = useNavigate();
  const [posts, setPosts] = useState<Post[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 12, total: 0, pages: 1 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    bookmarkService
      .getAll(page, 12)
      .then((res) => {
        setPosts(res.posts);
        setPagination(res.pagination);
      })
      .catch(() => toast.error('Could not load saved articles.'))
      .finally(() => setLoading(false));
  }, [page]);

  const handleToggleBookmark = async (post: Post) => {
    try {
      await bookmarkService.remove(post._id);
      setPosts((prev) => prev.filter((p) => p._id !== post._id));
      toast.success('Removed from your reading list.');
    } catch {
      toast.error('Failed to update bookmark.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <h1 className="font-serif text-3xl font-semibold">Reading List</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Stories you saved to read later or revisit.
        </p>
      </div>

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-72 rounded-xl" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="Your reading list is empty"
          description="Bookmark any story while browsing to save it right here."
          actionLabel="Explore stories"
          onAction={() => navigate('/explore')}
        />
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {posts.map((post) => (
              <PostCard key={post._id} post={post} onToggleBookmark={handleToggleBookmark} />
            ))}
          </div>
          <PaginationControls pagination={pagination} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
