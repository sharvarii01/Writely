import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  FileEdit,
  Heart,
  Eye,
  Bookmark,
  MessageCircle,
  PenSquare,
  ArrowRight,
} from 'lucide-react';
import { postService } from '@/services/endpoints';
import type { Post, UserDashboardStats } from '@/types';
import { useAuthStore } from '@/store/authStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate } from '@/utils/helpers';
import { toast } from 'sonner';

export function DashboardPage() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState<UserDashboardStats | null>(null);
  const [recentPosts, setRecentPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    postService
      .getMine({ limit: 5 })
      .then((res) => {
        setStats(res.stats);
        setRecentPosts(res.posts);
      })
      .catch(() => toast.error('Could not load dashboard metrics.'))
      .finally(() => setLoading(false));
  }, []);

  const statCards = [
    { label: 'Published', value: stats?.publishedPosts ?? 0, icon: FileText },
    { label: 'Drafts', value: stats?.draftPosts ?? 0, icon: FileEdit },
    { label: 'Total Likes', value: stats?.totalLikes ?? 0, icon: Heart },
    { label: 'Total Views', value: stats?.totalViews ?? 0, icon: Eye },
    { label: 'Responses', value: stats?.totalComments ?? 0, icon: MessageCircle },
    { label: 'Bookmarks', value: stats?.bookmarksCount ?? 0, icon: Bookmark },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="font-serif text-3xl font-semibold">
            Welcome back, {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track your published stories, resume drafts, and engage with readers.
          </p>
        </div>
        <Button asChild size="sm" className="gap-1.5 rounded-full px-5">
          <Link to="/write">
            <PenSquare className="h-4 w-4" />
            Write a story
          </Link>
        </Button>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {statCards.map(({ label, value, icon: Icon }) => (
            <Card key={label}>
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground">
                    {label}
                  </p>
                  <p className="mt-1 font-serif text-3xl font-semibold text-foreground">{value}</p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="font-serif text-xl">Recent Stories</CardTitle>
          <Link
            to="/dashboard/posts"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-14" />
              ))}
            </div>
          ) : recentPosts.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              You haven't started writing yet.{' '}
              <Link to="/write" className="text-primary font-medium hover:underline">
                Create your first article.
              </Link>
            </p>
          ) : (
            <div className="divide-y divide-border">
              {recentPosts.map((post) => (
                <div key={post._id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                  <div className="min-w-0 flex-1">
                    <Link
                      to={post.status === 'published' ? `/posts/${post.slug}` : `/edit/${post._id}`}
                      className="font-serif text-base font-semibold text-foreground hover:text-primary transition-colors truncate block"
                    >
                      {post.title}
                    </Link>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Updated {formatDate(post.updatedAt)} · {post.likesCount} likes ·{' '}
                      {post.commentsCount} responses
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={post.status === 'published' ? 'success' : 'secondary'}>
                      {post.status}
                    </Badge>
                    <Button variant="ghost" size="sm" asChild>
                      <Link to={`/edit/${post._id}`}>Edit</Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
