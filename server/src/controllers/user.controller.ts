import { Request, Response } from 'express';
import { User } from '../models/User';
import { Post } from '../models/Post';
import { Like } from '../models/Like';
import { Bookmark } from '../models/Bookmark';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthRequest } from '../middleware/auth';
import { sanitizePlainText } from '../utils/sanitize';

export const getUserProfile = asyncHandler(async (req: Request, res: Response) => {
  const username = req.params.username.toLowerCase();
  const user = await User.findOne({ username }).select(
    'name username profileImage bio socialLinks role status createdAt'
  );
  if (!user) {
    throw new AppError('Author not found.', 404);
  }

  const [postStats] = await Post.aggregate([
    { $match: { author: user._id, status: 'published' } },
    {
      $group: {
        _id: null,
        totalPosts: { $sum: 1 },
        totalLikes: { $sum: '$likesCount' },
        totalViews: { $sum: '$viewsCount' },
      },
    },
  ]);

  res.json({
    success: true,
    user,
    stats: {
      totalPosts: postStats?.totalPosts || 0,
      totalLikes: postStats?.totalLikes || 0,
      totalViews: postStats?.totalViews || 0,
    },
  });
});

export const updateProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!._id;
  const { name, bio, profileImage, socialLinks } = req.body;

  const updates: Record<string, unknown> = {};
  if (name !== undefined) updates.name = sanitizePlainText(name);
  if (bio !== undefined) updates.bio = sanitizePlainText(bio);
  if (profileImage !== undefined) updates.profileImage = profileImage;
  if (socialLinks !== undefined) {
    updates.socialLinks = {
      website: socialLinks.website ?? req.user!.socialLinks?.website ?? '',
      twitter: socialLinks.twitter ?? req.user!.socialLinks?.twitter ?? '',
      github: socialLinks.github ?? req.user!.socialLinks?.github ?? '',
      linkedin: socialLinks.linkedin ?? req.user!.socialLinks?.linkedin ?? '',
    };
  }

  const updated = await User.findByIdAndUpdate(userId, { $set: updates }, { new: true, runValidators: true });
  res.json({
    success: true,
    message: 'Profile updated successfully.',
    user: updated?.toJSON(),
  });
});

export const getUserPosts = asyncHandler(async (req: AuthRequest, res: Response) => {
  const username = req.params.username.toLowerCase();
  const user = await User.findOne({ username }).select('_id');
  if (!user) {
    throw new AppError('Author not found.', 404);
  }

  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const limit = Math.min(24, Math.max(1, parseInt(String(req.query.limit || '10'), 10) || 10));
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = { author: user._id, status: 'published' };

  const [posts, total] = await Promise.all([
    Post.find(filter)
      .sort({ publishedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('author', 'name username profileImage bio')
      .populate('category', 'name slug')
      .select('-content')
      .lean(),
    Post.countDocuments(filter),
  ]);

  let likedIds = new Set<string>();
  let bookmarkedIds = new Set<string>();
  if (req.user && posts.length > 0) {
    const postIds = posts.map((p) => p._id);
    const [likes, bookmarks] = await Promise.all([
      Like.find({ user: req.user._id, post: { $in: postIds } }).select('post').lean(),
      Bookmark.find({ user: req.user._id, post: { $in: postIds } }).select('post').lean(),
    ]);
    likedIds = new Set(likes.map((l) => l.post.toString()));
    bookmarkedIds = new Set(bookmarks.map((b) => b.post.toString()));
  }

  const enriched = posts.map((p) => ({
    ...p,
    isLiked: likedIds.has(p._id.toString()),
    isBookmarked: bookmarkedIds.has(p._id.toString()),
  }));

  res.json({
    success: true,
    posts: enriched,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit) || 1,
    },
  });
});
