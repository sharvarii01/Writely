import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Globe, Github, Linkedin, Twitter, Calendar, FileText, Heart, Eye, Settings } from 'lucide-react';
import { userService } from '@/services/endpoints';
import type { User, Post, Pagination } from '@/types';
import { useAuthStore } from '@/store/authStore';
import { UserAvatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { PostCard } from '@/components/blog/PostCard';
import { PaginationControls } from '@/components/common/PaginationControls';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate } from '@/utils/helpers';

export function AuthorProfilePage() {
  const { username } = useParams<{ username: string }>();
  const { user: currentUser } = useAuthStore();
  const [profile, setProfile] = useState<User | null>(null);
  const [stats, setStats] = useState({ totalPosts: 0, totalLikes: 0, totalViews: 0 });
  const [posts, setPosts] = useState<Post[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 9, total: 0, pages: 1 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!username) return;
    setLoading(true);
    Promise.all([
      userService.getProfile(username),
      userService.getUserPosts(username, page, 9),
    ])
      .then(([profileRes, postsRes]) => {
        setProfile(profileRes.user);
        setStats(profileRes.stats);
        setPosts(postsRes.posts);
        setPagination(postsRes.pagination);
      })
      .finally(() => setLoading(false));
  }, [username, page]);

  if (loading) {
    return (
      <div className="container py-12 space-y-6">
        <Skeleton className="h-44 rounded-2xl" />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-72 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="container py-24 text-center space-y-3">
        <h1 className="font-serif text-3xl font-semibold">Author not found</h1>
        <Link to="/explore" className="text-sm text-primary hover:underline">
          Explore Writely stories
        </Link>
      </div>
    );
  }

  const isMe = currentUser?._id === profile._id;
  const links = profile.socialLinks || {};

  return (
    <div className="container py-10 space-y-10">
      <div className="rounded-2xl border border-border bg-card p-6 sm:p-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col sm:flex-row gap-6">
            <UserAvatar
              src={profile.profileImage}
              name={profile.name}
              className="h-24 w-24 text-2xl"
            />
            <div className="space-y-3 max-w-xl">
              <div>
                <h1 className="font-serif text-3xl font-semibold text-foreground">{profile.name}</h1>
                <p className="text-sm text-muted-foreground">@{profile.username}</p>
              </div>
              <p className="text-sm leading-relaxed text-foreground/85">
                {profile.bio || 'No biography added yet.'}
              </p>
              <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground pt-1">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  Joined {formatDate(profile.createdAt)}
                </span>
                {links.website && (
                  <a href={links.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-primary">
                    <Globe className="h-3.5 w-3.5" />
                    Website
                  </a>
                )}
                {links.twitter && (
                  <a href={links.twitter} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-primary">
                    <Twitter className="h-3.5 w-3.5" />
                    Twitter
                  </a>
                )}
                {links.github && (
                  <a href={links.github} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-primary">
                    <Github className="h-3.5 w-3.5" />
                    GitHub
                  </a>
                )}
                {links.linkedin && (
                  <a href={links.linkedin} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-primary">
                    <Linkedin className="h-3.5 w-3.5" />
                    LinkedIn
                  </a>
                )}
              </div>
            </div>
          </div>

          {isMe && (
            <Button variant="outline" size="sm" asChild className="gap-1.5 shrink-0">
              <Link to="/dashboard/settings">
                <Settings className="h-4 w-4" />
                Edit Profile
              </Link>
            </Button>
          )}
        </div>

        <div className="mt-8 grid grid-cols-3 gap-4 border-t border-border pt-6 max-w-md">
          <div>
            <p className="flex items-center gap-1.5 text-2xl font-semibold text-foreground">
              <FileText className="h-4 w-4 text-primary" />
              {stats.totalPosts}
            </p>
            <p className="text-xs text-muted-foreground">Published</p>
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-2xl font-semibold text-foreground">
              <Heart className="h-4 w-4 text-primary" />
              {stats.totalLikes}
            </p>
            <p className="text-xs text-muted-foreground">Likes received</p>
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-2xl font-semibold text-foreground">
              <Eye className="h-4 w-4 text-primary" />
              {stats.totalViews}
            </p>
            <p className="text-xs text-muted-foreground">Total reads</p>
          </div>
        </div>
      </div>

      <section className="space-y-6">
        <h2 className="font-serif text-2xl font-semibold">Published Articles</h2>
        {posts.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No published stories yet"
            description={`${profile.name} hasn't published any stories yet.`}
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
      </section>
    </div>
  );
}
