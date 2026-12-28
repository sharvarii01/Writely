import { Response } from 'express';
import mongoose from 'mongoose';
import { Comment } from '../models/Comment';
import { Post } from '../models/Post';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthRequest } from '../middleware/auth';
import { sanitizePlainText } from '../utils/sanitize';

async function recalcPostCommentsCount(postId: mongoose.Types.ObjectId | string) {
  const count = await Comment.countDocuments({ post: postId });
  await Post.updateOne({ _id: postId }, { $set: { commentsCount: count } });
  return count;
}

export const getCommentsByPost = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { postId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(postId)) {
    throw new AppError('Invalid post identifier.', 400);
  }

  const allComments = await Comment.find({ post: postId })
    .sort({ createdAt: 1 })
    .populate('author', 'name username profileImage role')
    .lean();

  const currentUserId = req.user?._id.toString();

  const mapComment = (c: (typeof allComments)[number]) => {
    const likedBy = (c.likedBy || []).map((id) => id.toString());
    return {
      _id: c._id,
      post: c.post,
      author: c.author,
      content: c.content,
      parentComment: c.parentComment,
      likesCount: c.likesCount,
      isLiked: currentUserId ? likedBy.includes(currentUserId) : false,
      isReported: c.isReported,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
      replies: [] as unknown[],
    };
  };

  const mapped = allComments.map(mapComment);
  const byId = new Map<string, (typeof mapped)[number]>();
  for (const item of mapped) {
    byId.set(item._id.toString(), item);
  }

  const roots: typeof mapped = [];
  for (const item of mapped) {
    if (item.parentComment) {
      const parent = byId.get(item.parentComment.toString());
      if (parent) {
        parent.replies.push(item);
      } else {
        roots.push(item);
      }
    } else {
      roots.push(item);
    }
  }

  roots.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  res.json({
    success: true,
    comments: roots,
    totalCount: allComments.length,
  });
});

export const createComment = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { postId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(postId)) {
    throw new AppError('Invalid post identifier.', 400);
  }

  const post = await Post.findById(postId).select('_id status');
  if (!post || post.status !== 'published') {
    throw new AppError('Article not found.', 404);
  }

  const content = sanitizePlainText(req.body.content);
  if (!content) {
    throw new AppError('Comment cannot be empty.', 400);
  }

  const comment = await Comment.create({
    post: post._id,
    author: req.user!._id,
    content,
    parentComment: null,
  });

  await comment.populate('author', 'name username profileImage role');
  const totalCount = await recalcPostCommentsCount(post._id);

  res.status(201).json({
    success: true,
    message: 'Comment posted.',
    comment: {
      ...comment.toJSON(),
      isLiked: false,
      replies: [],
    },
    commentsCount: totalCount,
  });
});

export const replyToComment = asyncHandler(async (req: AuthRequest, res: Response) => {
  const parent = await Comment.findById(req.params.id);
  if (!parent) {
    throw new AppError('Parent comment not found.', 404);
  }

  const content = sanitizePlainText(req.body.content);
  if (!content) {
    throw new AppError('Reply cannot be empty.', 400);
  }

  // Keep threading clean at 2 levels by attaching reply-to-reply to the root comment
  const rootParentId = parent.parentComment || parent._id;

  const reply = await Comment.create({
    post: parent.post,
    author: req.user!._id,
    content,
    parentComment: rootParentId,
  });

  await reply.populate('author', 'name username profileImage role');
  const totalCount = await recalcPostCommentsCount(parent.post);

  res.status(201).json({
    success: true,
    message: 'Reply posted.',
    comment: {
      ...reply.toJSON(),
      isLiked: false,
      replies: [],
    },
    commentsCount: totalCount,
  });
});

export const updateComment = asyncHandler(async (req: AuthRequest, res: Response) => {
  const comment = await Comment.findById(req.params.id);
  if (!comment) {
    throw new AppError('Comment not found.', 404);
  }

  const isOwner = comment.author.toString() === req.user!._id.toString();
  const isAdmin = req.user!.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new AppError('You do not have permission to edit this comment.', 403);
  }

  const content = sanitizePlainText(req.body.content);
  if (!content) {
    throw new AppError('Comment cannot be empty.', 400);
  }

  comment.content = content;
  await comment.save();
  await comment.populate('author', 'name username profileImage role');

  res.json({
    success: true,
    message: 'Comment updated.',
    comment: {
      ...comment.toJSON(),
      isLiked: comment.likedBy.some((id) => id.toString() === req.user!._id.toString()),
    },
  });
});

export const deleteComment = asyncHandler(async (req: AuthRequest, res: Response) => {
  const comment = await Comment.findById(req.params.id);
  if (!comment) {
    throw new AppError('Comment not found.', 404);
  }

  const isOwner = comment.author.toString() === req.user!._id.toString();
  const isAdmin = req.user!.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new AppError('You do not have permission to delete this comment.', 403);
  }

  const postId = comment.post;
  // Remove replies as well if deleting a root comment
  await Comment.deleteMany({ $or: [{ _id: comment._id }, { parentComment: comment._id }] });
  const totalCount = await recalcPostCommentsCount(postId);

  res.json({
    success: true,
    message: 'Comment deleted.',
    commentsCount: totalCount,
  });
});

export const likeComment = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!._id;
  const comment = await Comment.findByIdAndUpdate(
    req.params.id,
    { $addToSet: { likedBy: userId } },
    { new: true }
  );
  if (!comment) {
    throw new AppError('Comment not found.', 404);
  }
  comment.likesCount = comment.likedBy.length;
  await comment.save();

  res.json({
    success: true,
    likesCount: comment.likesCount,
    isLiked: true,
  });
});

export const unlikeComment = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!._id;
  const comment = await Comment.findByIdAndUpdate(
    req.params.id,
    { $pull: { likedBy: userId } },
    { new: true }
  );
  if (!comment) {
    throw new AppError('Comment not found.', 404);
  }
  comment.likesCount = comment.likedBy.length;
  await comment.save();

  res.json({
    success: true,
    likesCount: comment.likesCount,
    isLiked: false,
  });
});

export const reportComment = asyncHandler(async (req: AuthRequest, res: Response) => {
  const reason = sanitizePlainText(req.body.reason || 'Inappropriate content');
  const comment = await Comment.findByIdAndUpdate(
    req.params.id,
    {
      $set: { isReported: true, reportReason: reason },
      $inc: { reportCount: 1 },
    },
    { new: true }
  );
  if (!comment) {
    throw new AppError('Comment not found.', 404);
  }
  res.json({
    success: true,
    message: 'Comment has been reported for moderator review.',
  });
});
