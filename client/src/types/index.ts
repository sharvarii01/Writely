export interface SocialLinks {
  website?: string;
  twitter?: string;
  github?: string;
  linkedin?: string;
}

export interface User {
  _id: string;
  name: string;
  username: string;
  email?: string;
  profileImage: string;
  bio: string;
  socialLinks?: SocialLinks;
  role: 'user' | 'admin';
  status: 'active' | 'suspended';
  createdAt: string;
  postsCount?: number;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description: string;
  postsCount?: number;
  createdAt?: string;
}

export interface Post {
  _id: string;
  title: string;
  slug: string;
  excerpt: string;
  content?: string;
  coverImage: string;
  author: Pick<User, '_id' | 'name' | 'username' | 'profileImage' | 'bio' | 'socialLinks'>;
  category: Pick<Category, '_id' | 'name' | 'slug' | 'description'>;
  tags: string[];
  status: 'draft' | 'published';
  featured: boolean;
  likesCount: number;
  commentsCount: number;
  bookmarksCount: number;
  viewsCount: number;
  readingTime: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  isLiked?: boolean;
  isBookmarked?: boolean;
}

export interface CommentItem {
  _id: string;
  post: string | { _id: string; title: string; slug: string };
  author: Pick<User, '_id' | 'name' | 'username' | 'profileImage' | 'role'>;
  content: string;
  parentComment: string | null;
  likesCount: number;
  isLiked?: boolean;
  isReported?: boolean;
  reportCount?: number;
  reportReason?: string;
  createdAt: string;
  updatedAt: string;
  replies?: CommentItem[];
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface UserDashboardStats {
  totalPosts: number;
  publishedPosts: number;
  draftPosts: number;
  totalLikes: number;
  totalComments: number;
  totalViews: number;
  bookmarksCount: number;
}

export interface AdminDashboardData {
  stats: {
    totalUsers: number;
    suspendedUsers: number;
    totalPosts: number;
    publishedPosts: number;
    draftPosts: number;
    totalComments: number;
    reportedComments: number;
    totalLikes: number;
    totalCategories: number;
  };
  charts: {
    statusBreakdown: { name: string; value: number }[];
    categoryDistribution: { name: string; count: number }[];
    activitySeries: { label: string; published: number; drafts: number }[];
  };
  recentPosts: Post[];
  recentUsers: User[];
}
