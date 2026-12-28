import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { Toaster } from 'sonner';
import { useAuthStore } from '@/store/authStore';

import { PublicLayout } from '@/layouts/PublicLayout';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { AdminLayout } from '@/layouts/AdminLayout';
import { ProtectedRoute, AdminRoute } from '@/components/common/RouteGuards';

import { HomePage } from '@/pages/public/HomePage';
import { ExplorePage } from '@/pages/public/ExplorePage';
import { ArticleDetailPage } from '@/pages/public/ArticleDetailPage';
import { CategoryPage } from '@/pages/public/CategoryPage';
import { AuthorProfilePage } from '@/pages/public/AuthorProfilePage';
import { LoginPage } from '@/pages/public/LoginPage';
import { RegisterPage } from '@/pages/public/RegisterPage';

import { DashboardPage } from '@/pages/user/DashboardPage';
import { EditorPage } from '@/pages/user/EditorPage';
import { MyPostsPage } from '@/pages/user/MyPostsPage';
import { BookmarksPage } from '@/pages/user/BookmarksPage';
import { SettingsPage } from '@/pages/user/SettingsPage';

import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage';
import { AdminPostsPage } from '@/pages/admin/AdminPostsPage';
import { AdminCommentsPage } from '@/pages/admin/AdminCommentsPage';
import { AdminCategoriesPage } from '@/pages/admin/AdminCategoriesPage';

function NotFoundPage() {
  return (
    <div className="container flex min-h-[60vh] flex-col items-center justify-center text-center space-y-4">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">404</p>
      <h1 className="font-serif text-4xl font-semibold">Page not found</h1>
      <p className="max-w-md text-sm text-muted-foreground">
        The page you are looking for does not exist or may have been moved.
      </p>
      <Link to="/" className="text-sm font-medium text-primary hover:underline underline-offset-4">
        Return to Writely home
      </Link>
    </div>
  );
}

export default function App() {
  const fetchMe = useAuthStore((s) => s.fetchMe);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  return (
    <BrowserRouter>
      <Toaster position="bottom-right" richColors closeButton />
      <Routes>
        {/* Public Routes */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/posts/:slug" element={<ArticleDetailPage />} />
          <Route path="/categories/:slug" element={<CategoryPage />} />
          <Route path="/authors/:username" element={<AuthorProfilePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        {/* Distraction-Free Writer Editor */}
        <Route
          path="/write"
          element={
            <ProtectedRoute>
              <EditorPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/edit/:id"
          element={
            <ProtectedRoute>
              <EditorPage />
            </ProtectedRoute>
          }
        />

        {/* User Dashboard */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="posts" element={<MyPostsPage mode="all" />} />
          <Route path="drafts" element={<MyPostsPage mode="drafts" />} />
          <Route path="bookmarks" element={<BookmarksPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>

        {/* Admin Dashboard */}
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminLayout />
            </AdminRoute>
          }
        >
          <Route index element={<AdminDashboardPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="posts" element={<AdminPostsPage />} />
          <Route path="comments" element={<AdminCommentsPage />} />
          <Route path="categories" element={<AdminCategoriesPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
