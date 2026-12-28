import { Response } from 'express';
import mongoose from 'mongoose';
import { Like } from '../models/Like';
import { Bookmark } from '../models/Bookmark';
import { Post } from '../models/Post';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthRequest } from '../middleware/auth';

export const likePost = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { postId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(postId)) {
    throw new AppError('Invalid post identifier.', 400);
  }

  const post = await Post.findById(postId).select('_id status');
  if (!post || post.status !== 'published') {
    throw new AppError('Article not found.', 404);
  }

  try {
    await Like.create({ user: req.user!._id, post: post._id });
  } catch (err) {
    if ((err as { code?: number }).code !== 11000) throw err;
    // Already liked; idempotent response
  }

  const likesCount = await Like.countDocuments({ post: post._id });
  await Post.updateOne({ _id: post._id }, { $set: { likesCount } });

  res.status(201).json({
    success: true,
    isLiked: true,
    likesCount,
  });
});

export const unlikePost = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { postId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(postId)) {
    throw new AppError('Invalid post identifier.', 400);
  }

  await Like.deleteOne({ user: req.user!._id, post: postId });
  const likesCount = await Like.countDocuments({ post: postId });
  await Post.updateOne({ _id: postId }, { $set: { likesCount } });

  res.json({
    success: true,
    isLiked: false,
    likesCount,
  });
});

export const getBookmarks = asyncHandler(async (req: AuthRequest, res: Response) => {
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const limit = Math.min(30, Math.max(1, parseInt(String(req.query.limit || '12'), 10) || 12));
  const skip = (page - 1) * limit;

  const [bookmarks, total] = await Promise.all([
    Bookmark.find({ user: req.user!._id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate({
        path: 'post',
        select: '-content',
        populate: [
          { path: 'author', select: 'name username profileImage' },
          { path: 'category', select: 'name slug' },
        ],
      })
      .lean(),
    Bookmark.countDocuments({ user: req.user!._id }),
  ]);

  const validPosts = bookmarks
    .map((b) => b.post as unknown as { _id: mongoose.Types.ObjectId; status?: string } | null)
    .filter((p): p is { _id: mongoose.Types.ObjectId; status?: string } => Boolean(p && p.status === 'published'));

  const likedIds = new Set(
    (
      await Like.find({
        user: req.user!._id,
        post: { $in: validPosts.map((p) => p._id) },
      })
        .select('post')
        .lean()
    ).map((l) => l.post.toString())
  );

  const posts = validPosts.map((p) => ({
    ...p,
    isLiked: likedIds.has(p._id.toString()),
    isBookmarked: true,
  }));

  res.json({
    success: true,
    posts,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
  });
});

export const addBookmark = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { postId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(postId)) {
    throw new AppError('Invalid post identifier.', 400);
  }

  const post = await Post.findById(postId).select('_id status');
  if (!post || post.status !== 'published') {
    throw new AppError('Article not found.', 404);
  }

  try {
    await Bookmark.create({ user: req.user!._id, post: post._id });
  } catch (err) {
    if ((err as { code?: number }).code !== 11000) throw err;
  }

  const bookmarksCount = await Bookmark.countDocuments({ post: post._id });
  await Post.updateOne({ _id: post._id }, { $set: { bookmarksCount } });

  res.status(201).json({
    success: true,
    message: 'Saved to your reading list.',
    isBookmarked: true,
    bookmarksCount,
  });
});

export const removeBookmark = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { postId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(postId)) {
    throw new AppError('Invalid post identifier.', 400);
  }

  await Bookmark.deleteOne({ user: req.user!._id, post: postId });
  const bookmarksCount = await Bookmark.countDocuments({ post: postId });
  await Post.updateOne({ _id: postId }, { $set: { bookmarksCount } });

  res.json({
    success: true,
    message: 'Removed from your reading list.',
    isBookmarked: false,
    bookmarksCount,
  });
});
