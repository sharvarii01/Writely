import { Request, Response } from 'express';
import { User } from '../models/User';
import { Post } from '../models/Post';
import { Comment } from '../models/Comment';
import { Like } from '../models/Like';
import { Category } from '../models/Category';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthRequest } from '../middleware/auth';

export const getDashboardStats = asyncHandler(async (_req: Request, res: Response) => {
  const [
    totalUsers,
    suspendedUsers,
    totalPosts,
    publishedPosts,
    draftPosts,
    totalComments,
    reportedComments,
    totalLikes,
    totalCategories,
    recentPosts,
    recentUsers,
    categoryDist,
    monthlyActivity,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ status: 'suspended' }),
    Post.countDocuments(),
    Post.countDocuments({ status: 'published' }),
    Post.countDocuments({ status: 'draft' }),
    Comment.countDocuments(),
    Comment.countDocuments({ isReported: true }),
    Like.countDocuments(),
    Category.countDocuments(),
    Post.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('author', 'name username profileImage')
      .populate('category', 'name slug')
      .select('title slug status likesCount commentsCount viewsCount createdAt publishedAt')
      .lean(),
    User.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select('name username email profileImage role status createdAt')
      .lean(),
    Post.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'category',
        },
      },
      { $unwind: '$category' },
      { $project: { _id: 0, name: '$category.name', count: 1 } },
      { $sort: { count: -1 } },
    ]),
    Post.aggregate([
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          published: { $sum: { $cond: [{ $eq: ['$status', 'published'] }, 1, 0] } },
          drafts: { $sum: { $cond: [{ $eq: ['$status', 'draft'] }, 1, 0] } },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 12 },
    ]),
  ]);

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const activitySeries = monthlyActivity.map((item) => ({
    label: `${months[item._id.month - 1]} ${item._id.year}`,
    published: item.published,
    drafts: item.drafts,
  }));

  res.json({
    success: true,
    stats: {
      totalUsers,
      suspendedUsers,
      totalPosts,
      publishedPosts,
      draftPosts,
      totalComments,
      reportedComments,
      totalLikes,
      totalCategories,
    },
    charts: {
      statusBreakdown: [
        { name: 'Published', value: publishedPosts },
        { name: 'Drafts', value: draftPosts },
      ],
      categoryDistribution: categoryDist,
      activitySeries,
    },
    recentPosts,
    recentUsers,
  });
});

export const getAdminUsers = asyncHandler(async (req: Request, res: Response) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const status = typeof req.query.status === 'string' ? req.query.status : '';
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(String(req.query.limit || '15'), 10) || 15));
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = {};
  if (status === 'active' || status === 'suspended') filter.status = status;
  if (q) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ name: regex }, { username: regex }, { email: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  const userIds = users.map((u) => u._id);
  const postCounts = await Post.aggregate([
    { $match: { author: { $in: userIds } } },
    { $group: { _id: '$author', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(postCounts.map((r) => [r._id.toString(), r.count]));

  res.json({
    success: true,
    users: users.map((u) => ({ ...u, postsCount: countMap.get(u._id.toString()) || 0 })),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
  });
});

export const updateUserStatus = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { status } = req.body;

  if (id === req.user!._id.toString()) {
    throw new AppError('You cannot suspend your own administrator account.', 400);
  }

  const user = await User.findById(id);
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  user.status = status;
  await user.save();

  res.json({
    success: true,
    message: status === 'suspended' ? 'User account suspended.' : 'User account reactivated.',
    user: user.toJSON(),
  });
});

export const getAdminPosts = asyncHandler(async (req: Request, res: Response) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const status = typeof req.query.status === 'string' ? req.query.status : '';
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(String(req.query.limit || '15'), 10) || 15));
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = {};
  if (status === 'draft' || status === 'published') filter.status = status;
  if (q) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ title: regex }, { excerpt: regex }, { tags: regex }];
  }

  const [posts, total] = await Promise.all([
    Post.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('author', 'name username profileImage')
      .populate('category', 'name slug')
      .select('-content')
      .lean(),
    Post.countDocuments(filter),
  ]);

  res.json({
    success: true,
    posts,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
  });
});

export const toggleFeaturedPost = asyncHandler(async (req: Request, res: Response) => {
  const post = await Post.findByIdAndUpdate(
    req.params.id,
    { $set: { featured: Boolean(req.body.featured) } },
    { new: true }
  ).select('title featured status');

  if (!post) {
    throw new AppError('Article not found.', 404);
  }

  res.json({
    success: true,
    message: post.featured ? 'Article marked as featured.' : 'Article removed from featured.',
    post,
  });
});

export const getAdminComments = asyncHandler(async (req: Request, res: Response) => {
  const reportedOnly = req.query.reported === 'true';
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(String(req.query.limit || '20'), 10) || 20));
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = {};
  if (reportedOnly) filter.isReported = true;
  if (q) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.content = new RegExp(escaped, 'i');
  }

  const [comments, total] = await Promise.all([
    Comment.find(filter)
      .sort({ isReported: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('author', 'name username profileImage')
      .populate('post', 'title slug')
      .lean(),
    Comment.countDocuments(filter),
  ]);

  res.json({
    success: true,
    comments,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
  });
});

export const dismissCommentReport = asyncHandler(async (req: Request, res: Response) => {
  const comment = await Comment.findByIdAndUpdate(
    req.params.id,
    { $set: { isReported: false, reportCount: 0, reportReason: '' } },
    { new: true }
  );
  if (!comment) {
    throw new AppError('Comment not found.', 404);
  }
  res.json({ success: true, message: 'Report dismissed.', comment });
});
