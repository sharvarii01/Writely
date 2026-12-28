import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Trash2, CheckCircle2, AlertTriangle, MessageSquare } from 'lucide-react';
import { adminService } from '@/services/endpoints';
import type { CommentItem, Pagination } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/common/EmptyState';
import { PaginationControls } from '@/components/common/PaginationControls';
import { formatRelativeDate, getApiErrorMessage } from '@/utils/helpers';
import { toast } from 'sonner';

export function AdminCommentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const reportedOnly = searchParams.get('reported') === 'true';
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, pages: 1 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const loadComments = async () => {
    setLoading(true);
    try {
      const res = await adminService.getComments({
        reported: reportedOnly || undefined,
        page,
        limit: 20,
      });
      setComments(res.comments);
      setPagination(res.pagination);
    } catch {
      toast.error('Failed to load comments.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComments();
  }, [reportedOnly, page]);

  const handleDismiss = async (id: string) => {
    try {
      await adminService.dismissReport(id);
      toast.success('Report dismissed.');
      loadComments();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await adminService.deleteComment(id);
      setComments((prev) => prev.filter((c) => c._id !== id));
      toast.success('Comment removed.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold">Comment Moderation</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Review reader responses and act on reported comments.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant={!reportedOnly ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              setSearchParams({});
              setPage(1);
            }}
          >
            All comments
          </Button>
          <Button
            variant={reportedOnly ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              setSearchParams({ reported: 'true' });
              setPage(1);
            }}
            className="gap-1.5"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            Reported only
          </Button>
        </div>
      </div>

      {loading ? (
        <p className="py-12 text-center text-sm text-muted-foreground">Loading comments...</p>
      ) : comments.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title={reportedOnly ? 'No reported comments' : 'No comments yet'}
          description={
            reportedOnly
              ? 'Everything is calm. There are currently no flagged comments awaiting review.'
              : 'Reader responses will appear here once articles receive discussion.'
          }
        />
      ) : (
        <div className="divide-y divide-border rounded-xl border border-border bg-card">
          {comments.map((c) => {
            const postObj = typeof c.post === 'object' ? c.post : null;
            return (
              <div key={c._id} className="p-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-foreground">{c.author?.name}</span>
                    <span className="text-muted-foreground">@{c.author?.username}</span>
                    <span className="text-muted-foreground">· {formatRelativeDate(c.createdAt)}</span>
                    {c.isReported && (
                      <Badge variant="warning" className="gap-1">
                        <AlertTriangle className="h-3 w-3" />
                        Reported ({c.reportCount || 1})
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm leading-relaxed text-foreground/90">{c.content}</p>
                  {postObj && (
                    <Link
                      to={`/posts/${postObj.slug}`}
                      className="inline-block text-xs text-primary hover:underline"
                    >
                      On: {postObj.title}
                    </Link>
                  )}
                  {c.isReported && c.reportReason && (
                    <p className="text-xs text-amber-700">Reason: {c.reportReason}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {c.isReported && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDismiss(c._id)}
                      className="gap-1.5"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Dismiss
                    </Button>
                  )}
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleDelete(c._id)}
                    className="gap-1.5"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <PaginationControls pagination={pagination} onPageChange={setPage} />
    </div>
  );
}
