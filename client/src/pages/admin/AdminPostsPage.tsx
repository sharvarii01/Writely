import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Star, Trash2, ExternalLink } from 'lucide-react';
import { adminService } from '@/services/endpoints';
import type { Post, Pagination } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { PaginationControls } from '@/components/common/PaginationControls';
import { useDebounce } from '@/hooks/useDebounce';
import { formatDate, getApiErrorMessage, cn } from '@/utils/helpers';
import { toast } from 'sonner';

export function AdminPostsPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 15, total: 0, pages: 1 });
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<Post | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadPosts = async () => {
    setLoading(true);
    try {
      const res = await adminService.getPosts({
        q: debouncedSearch || undefined,
        status: statusFilter || undefined,
        page,
        limit: 15,
      });
      setPosts(res.posts);
      setPagination(res.pagination);
    } catch {
      toast.error('Could not load articles.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, [debouncedSearch, statusFilter, page]);

  const handleToggleFeatured = async (post: Post) => {
    try {
      const res = await adminService.toggleFeatured(post._id, !post.featured);
      setPosts((prev) =>
        prev.map((p) => (p._id === post._id ? { ...p, featured: !p.featured } : p))
      );
      toast.success(res.message);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminService.deletePost(deleteTarget._id);
      setPosts((prev) => prev.filter((p) => p._id !== deleteTarget._id));
      setDeleteTarget(null);
      toast.success('Article removed.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <h1 className="font-serif text-3xl font-semibold">Blog Management</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Curate featured stories, filter drafts and published posts, or remove violating content.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search articles by title or tag..."
            className="h-10 w-full rounded-md border border-input bg-card pl-9 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/25"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-md border border-input bg-card px-3 text-sm"
        >
          <option value="">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-secondary/45 text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Article</th>
              <th className="px-4 py-3 font-medium">Author</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Engagement</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">
                  Loading articles...
                </td>
              </tr>
            ) : posts.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">
                  No articles found.
                </td>
              </tr>
            ) : (
              posts.map((p) => (
                <tr key={p._id} className="hover:bg-secondary/20 transition-colors">
                  <td className="px-4 py-3.5 max-w-xs">
                    <Link
                      to={`/posts/${p.slug}`}
                      className="font-medium text-foreground hover:text-primary line-clamp-1"
                    >
                      {p.title}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {p.category?.name} · {formatDate(p.publishedAt || p.createdAt)}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-muted-foreground">
                    @{p.author?.username}
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge variant={p.status === 'published' ? 'success' : 'secondary'}>
                      {p.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-muted-foreground">
                    {p.likesCount} likes · {p.commentsCount} comments · {p.viewsCount} views
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleToggleFeatured(p)}
                        title={p.featured ? 'Remove featured' : 'Mark as featured'}
                      >
                        <Star
                          className={cn(
                            'h-4 w-4',
                            p.featured ? 'fill-amber-500 text-amber-500' : 'text-muted-foreground'
                          )}
                        />
                      </Button>
                      <Button variant="ghost" size="icon" asChild title="View article">
                        <Link to={`/posts/${p.slug}`}>
                          <ExternalLink className="h-4 w-4" />
                        </Link>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteTarget(p)}
                        className="text-destructive hover:text-destructive"
                        title="Delete article"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <PaginationControls pagination={pagination} onPageChange={setPage} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete article"
        description={`Permanently delete "${deleteTarget?.title}"? This removes the article and all associated interactions.`}
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
