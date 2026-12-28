import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  FileText,
  CheckCircle2,
  FileEdit,
  MessageSquare,
  Heart,
  AlertTriangle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { adminService } from '@/services/endpoints';
import type { AdminDashboardData } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate } from '@/utils/helpers';
import { toast } from 'sonner';

const PIE_COLORS = ['#1F4E3D', '#C9BFA9'];

export function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService
      .getDashboard()
      .then(setData)
      .catch(() => toast.error('Failed to load admin analytics.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-80 rounded-xl" />
          <Skeleton className="h-80 rounded-xl" />
        </div>
      </div>
    );
  }

  const { stats, charts, recentPosts, recentUsers } = data;

  const kpis = [
    { label: 'Total Users', value: stats.totalUsers, icon: Users, sub: `${stats.suspendedUsers} suspended` },
    { label: 'Total Articles', value: stats.totalPosts, icon: FileText, sub: `${stats.totalCategories} categories` },
    { label: 'Published', value: stats.publishedPosts, icon: CheckCircle2, sub: 'Live stories' },
    { label: 'Drafts', value: stats.draftPosts, icon: FileEdit, sub: 'Unpublished' },
    { label: 'Total Comments', value: stats.totalComments, icon: MessageSquare, sub: `${stats.reportedComments} reported` },
    { label: 'Total Likes', value: stats.totalLikes, icon: Heart, sub: 'Across all posts' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold">Platform Overview</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Monitor publishing velocity, community growth, and moderation queues.
          </p>
        </div>
        {stats.reportedComments > 0 && (
          <Link to="/admin/comments?reported=true">
            <Badge variant="warning" className="gap-1.5 px-3 py-1 text-xs">
              <AlertTriangle className="h-3.5 w-3.5" />
              {stats.reportedComments} reported comment(s) need review
            </Badge>
          </Link>
        )}
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {kpis.map(({ label, value, icon: Icon, sub }) => (
          <Card key={label}>
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground">
                  {label}
                </p>
                <p className="mt-1 font-serif text-3xl font-semibold">{value}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Icon className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="font-serif text-xl">Publishing Activity</CardTitle>
            <CardDescription>Published vs draft articles over time</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            {charts.activitySeries.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No activity data yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.activitySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E0D7" />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="#6F6A61" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#6F6A61" />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="published" name="Published" fill="#1F4E3D" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="drafts" name="Drafts" fill="#C9BFA9" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="font-serif text-xl">Article Status</CardTitle>
            <CardDescription>Published vs draft distribution</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.statusBreakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  innerRadius={58}
                  outerRadius={88}
                  paddingAngle={4}
                >
                  {charts.statusBreakdown.map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Category Distribution Bar */}
      {charts.categoryDistribution.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-xl">Articles by Category</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.categoryDistribution} layout="vertical" margin={{ left: 24 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E0D7" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} stroke="#6F6A61" />
                <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 12 }} stroke="#6F6A61" />
                <Tooltip />
                <Bar dataKey="count" name="Articles" fill="#1F4E3D" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="font-serif text-lg">Recent Articles</CardTitle>
            <Link to="/admin/posts" className="text-xs font-medium text-primary hover:underline">
              Manage all
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-border">
            {recentPosts.map((p) => (
              <div key={p._id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <Link
                    to={`/posts/${p.slug}`}
                    className="block truncate text-sm font-medium hover:text-primary"
                  >
                    {p.title}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {p.author?.name} · {formatDate(p.createdAt)}
                  </p>
                </div>
                <Badge variant={p.status === 'published' ? 'success' : 'secondary'}>
                  {p.status}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="font-serif text-lg">New Members</CardTitle>
            <Link to="/admin/users" className="text-xs font-medium text-primary hover:underline">
              Manage all
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-border">
            {recentUsers.map((u) => (
              <div key={u._id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <Link
                    to={`/authors/${u.username}`}
                    className="block truncate text-sm font-medium hover:text-primary"
                  >
                    {u.name}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    @{u.username} · {formatDate(u.createdAt)}
                  </p>
                </div>
                <Badge variant={u.role === 'admin' ? 'default' : 'outline'}>{u.role}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
