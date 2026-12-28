import { api } from './api';
import type {
  User,
  Category,
  Post,
  CommentItem,
  Pagination,
  UserDashboardStats,
  AdminDashboardData,
  SocialLinks,
} from '@/types';

// Auth
export const authService = {
  register: async (data: {
    name: string;
    username: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) => {
    const res = await api.post<{ success: boolean; user: User; message: string }>(
      '/auth/register',
      data
    );
    return res.data;
  },
  login: async (data: { email: string; password: string }) => {
    const res = await api.post<{ success: boolean; user: User; message: string }>(
      '/auth/login',
      data
    );
    return res.data;
  },
  logout: async () => {
    const res = await api.post<{ success: boolean; message: string }>('/auth/logout');
    return res.data;
  },
  me: async () => {
    const res = await api.get<{ success: boolean; user: User }>('/auth/me');
    return res.data;
  },
};

// Users
export const userService = {
  getProfile: async (username: string) => {
    const res = await api.get<{
      success: boolean;
      user: User;
      stats: { totalPosts: number; totalLikes: number; totalViews: number };
    }>(`/users/${username}`);
    return res.data;
  },
  getUserPosts: async (username: string, page = 1, limit = 9) => {
    const res = await api.get<{ success: boolean; posts: Post[]; pagination: Pagination }>(
      `/users/${username}/posts`,
      { params: { page, limit } }
    );
    return res.data;
  },
  updateProfile: async (data: {
    name?: string;
    bio?: string;
    profileImage?: string;
    socialLinks?: SocialLinks;
  }) => {
    const res = await api.put<{ success: boolean; user: User; message: string }>(
      '/users/profile',
      data
    );
    return res.data;
  },
};

// Categories
export const categoryService = {
  getAll: async () => {
    const res = await api.get<{ success: boolean; categories: Category[] }>('/categories');
    return res.data.categories;
  },
  getBySlug: async (slug: string) => {
    const res = await api.get<{ success: boolean; category: Category }>(`/categories/${slug}`);
    return res.data.category;
  },
  create: async (data: { name: string; description?: string }) => {
    const res = await api.post<{ success: boolean; category: Category; message: string }>(
      '/categories',
      data
    );
    return res.data;
  },
  update: async (id: string, data: { name?: string; description?: string }) => {
    const res = await api.put<{ success: boolean; category: Category; message: string }>(
      `/categories/${id}`,
      data
    );
    return res.data;
  },
  remove: async (id: string) => {
    const res = await api.delete<{ success: boolean; message: string }>(`/categories/${id}`);
    return res.data;
  },
};

// Posts
export const postService = {
  getAll: async (params?: {
    page?: number;
    limit?: number;
    category?: string;
    tag?: string;
    author?: string;
    sort?: string;
  }) => {
    const res = await api.get<{ success: boolean; posts: Post[]; pagination: Pagination }>(
      '/posts',
      { params }
    );
    return res.data;
  },
  getFeatured: async () => {
    const res = await api.get<{ success: boolean; posts: Post[] }>('/posts/featured');
    return res.data.posts;
  },
  getTrending: async (limit = 6) => {
    const res = await api.get<{ success: boolean; posts: Post[] }>('/posts/trending', {
      params: { limit },
    });
    return res.data.posts;
  },
  search: async (params: {
    q?: string;
    category?: string;
    tag?: string;
    sort?: string;
    page?: number;
    limit?: number;
  }) => {
    const res = await api.get<{
      success: boolean;
      posts: Post[];
      popularTags: { tag: string; count: number }[];
      pagination: Pagination;
    }>('/posts/search', { params });
    return res.data;
  },
  getBySlug: async (slug: string) => {
    const res = await api.get<{ success: boolean; post: Post; relatedPosts: Post[] }>(
      `/posts/${slug}`
    );
    return res.data;
  },
  getById: async (id: string) => {
    const res = await api.get<{ success: boolean; post: Post }>(`/posts/id/${id}`);
    return res.data.post;
  },
  getMine: async (params?: { status?: 'draft' | 'published'; page?: number; limit?: number }) => {
    const res = await api.get<{
      success: boolean;
      posts: Post[];
      stats: UserDashboardStats;
      pagination: Pagination;
    }>('/posts/my', { params });
    return res.data;
  },
  create: async (data: {
    title: string;
    excerpt?: string;
    content: string;
    coverImage?: string;
    category: string;
    tags?: string[];
    status: 'draft' | 'published';
  }) => {
    const res = await api.post<{ success: boolean; post: Post; message: string }>('/posts', data);
    return res.data;
  },
  update: async (
    id: string,
    data: Partial<{
      title: string;
      excerpt: string;
      content: string;
      coverImage: string;
      category: string;
      tags: string[];
      status: 'draft' | 'published';
    }>
  ) => {
    const res = await api.put<{ success: boolean; post: Post; message: string }>(
      `/posts/${id}`,
      data
    );
    return res.data;
  },
  remove: async (id: string) => {
    const res = await api.delete<{ success: boolean; message: string }>(`/posts/${id}`);
    return res.data;
  },
  uploadImage: async (file: File) => {
    const formData = new FormData();
    formData.append('image', file);
    const res = await api.post<{ success: boolean; url: string; storage: string }>(
      '/posts/upload',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return res.data;
  },
  like: async (postId: string) => {
    const res = await api.post<{ success: boolean; isLiked: boolean; likesCount: number }>(
      `/posts/${postId}/like`
    );
    return res.data;
  },
  unlike: async (postId: string) => {
    const res = await api.delete<{ success: boolean; isLiked: boolean; likesCount: number }>(
      `/posts/${postId}/like`
    );
    return res.data;
  },
};

// Bookmarks
export const bookmarkService = {
  getAll: async (page = 1, limit = 12) => {
    const res = await api.get<{ success: boolean; posts: Post[]; pagination: Pagination }>(
      '/bookmarks',
      { params: { page, limit } }
    );
    return res.data;
  },
  add: async (postId: string) => {
    const res = await api.post<{
      success: boolean;
      isBookmarked: boolean;
      bookmarksCount: number;
      message: string;
    }>(`/bookmarks/${postId}`);
    return res.data;
  },
  remove: async (postId: string) => {
    const res = await api.delete<{
      success: boolean;
      isBookmarked: boolean;
      bookmarksCount: number;
      message: string;
    }>(`/bookmarks/${postId}`);
    return res.data;
  },
};

// Comments
export const commentService = {
  getByPost: async (postId: string) => {
    const res = await api.get<{
      success: boolean;
      comments: CommentItem[];
      totalCount: number;
    }>(`/posts/${postId}/comments`);
    return res.data;
  },
  create: async (postId: string, content: string) => {
    const res = await api.post<{
      success: boolean;
      comment: CommentItem;
      commentsCount: number;
      message: string;
    }>(`/posts/${postId}/comments`, { content });
    return res.data;
  },
  reply: async (commentId: string, content: string) => {
    const res = await api.post<{
      success: boolean;
      comment: CommentItem;
      commentsCount: number;
      message: string;
    }>(`/comments/${commentId}/replies`, { content });
    return res.data;
  },
  update: async (commentId: string, content: string) => {
    const res = await api.put<{ success: boolean; comment: CommentItem; message: string }>(
      `/comments/${commentId}`,
      { content }
    );
    return res.data;
  },
  remove: async (commentId: string) => {
    const res = await api.delete<{
      success: boolean;
      commentsCount: number;
      message: string;
    }>(`/comments/${commentId}`);
    return res.data;
  },
  like: async (commentId: string) => {
    const res = await api.post<{ success: boolean; likesCount: number; isLiked: boolean }>(
      `/comments/${commentId}/like`
    );
    return res.data;
  },
  unlike: async (commentId: string) => {
    const res = await api.delete<{ success: boolean; likesCount: number; isLiked: boolean }>(
      `/comments/${commentId}/like`
    );
    return res.data;
  },
  report: async (commentId: string, reason = 'Inappropriate content') => {
    const res = await api.post<{ success: boolean; message: string }>(
      `/comments/${commentId}/report`,
      { reason }
    );
    return res.data;
  },
};

// Admin
export const adminService = {
  getDashboard: async () => {
    const res = await api.get<{ success: boolean } & AdminDashboardData>('/admin/dashboard');
    return res.data;
  },
  getUsers: async (params?: { q?: string; status?: string; page?: number; limit?: number }) => {
    const res = await api.get<{ success: boolean; users: User[]; pagination: Pagination }>(
      '/admin/users',
      { params }
    );
    return res.data;
  },
  updateUserStatus: async (id: string, status: 'active' | 'suspended') => {
    const res = await api.patch<{ success: boolean; user: User; message: string }>(
      `/admin/users/${id}/status`,
      { status }
    );
    return res.data;
  },
  getPosts: async (params?: { q?: string; status?: string; page?: number; limit?: number }) => {
    const res = await api.get<{ success: boolean; posts: Post[]; pagination: Pagination }>(
      '/admin/posts',
      { params }
    );
    return res.data;
  },
  toggleFeatured: async (id: string, featured: boolean) => {
    const res = await api.patch<{ success: boolean; message: string }>(
      `/admin/posts/${id}/featured`,
      { featured }
    );
    return res.data;
  },
  deletePost: async (id: string) => {
    const res = await api.delete<{ success: boolean; message: string }>(`/admin/posts/${id}`);
    return res.data;
  },
  getComments: async (params?: { reported?: boolean; q?: string; page?: number; limit?: number }) => {
    const res = await api.get<{
      success: boolean;
      comments: CommentItem[];
      pagination: Pagination;
    }>('/admin/comments', { params });
    return res.data;
  },
  dismissReport: async (id: string) => {
    const res = await api.patch<{ success: boolean; message: string }>(
      `/admin/comments/${id}/dismiss-report`
    );
    return res.data;
  },
  deleteComment: async (id: string) => {
    const res = await api.delete<{ success: boolean; message: string }>(`/admin/comments/${id}`);
    return res.data;
  },
};
