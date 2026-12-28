import { Response } from 'express';
import mongoose from 'mongoose';
import { Post } from '../models/Post';
import { Category } from '../models/Category';
import { User } from '../models/User';
import { Like } from '../models/Like';
import { Bookmark } from '../models/Bookmark';
import { Comment } from '../models/Comment';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthRequest } from '../middleware/auth';
import { sanitizeRichText, sanitizePlainText } from '../utils/sanitize';
import { createSlug } from '../utils/slug';
import { calculateReadingTime, generateExcerpt } from '../utils/readingTime';
import { storeImage } from '../middleware/upload';

async function attachUserFlags<T extends { _id: mongoose.Types.ObjectId }>(
  posts: T[],
  userId?: mongoose.Types.ObjectId
) {
  if (!userId || posts.length === 0) {
    return posts.map((p) => ({ ...p, isLiked: false, isBookmarked: false }));
  }
  const postIds = posts.map((p) => p._id);
  const [likes, bookmarks] = await Promise.all([
    Like.find({ user: userId, post: { $in: postIds } }).select('post').lean(),
    Bookmark.find({ user: userId, post: { $in: postIds } }).select('post').lean(),
  ]);
  const likedSet = new Set(likes.map((l) => l.post.toString()));
  const bookmarkSet = new Set(bookmarks.map((b) => b.post.toString()));

  return posts.map((p) => ({
    ...p,
    isLiked: likedSet.has(p._id.toString()),
    isBookmarked: bookmarkSet.has(p._id.toString()),
  }));
}

async function resolveUniqueSlug(title: string, excludeId?: mongoose.Types.ObjectId): Promise<string> {
  const base = createSlug(title);
  const existing = await Post.findOne({
    slug: base,
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  }).select('_id');
  if (!existing) return base;
  return createSlug(title, true);
}

export const getPosts = asyncHandler(async (req: AuthRequest, res: Response) => {
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const limit = Math.min(30, Math.max(1, parseInt(String(req.query.limit || '9'), 10) || 9));
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = { status: 'published' };

  if (req.query.category && typeof req.query.category === 'string') {
    const cat = mongoose.Types.ObjectId.isValid(req.query.category)
      ? await Category.findById(req.query.category).select('_id')
      : await Category.findOne({ slug: req.query.category.toLowerCase() }).select('_id');
    if (!cat) {
      return res.json({
        success: true,
        posts: [],
        pagination: { page, limit, total: 0, pages: 1 },
      });
    }
    filter.category = cat._id;
  }

  if (req.query.tag && typeof req.query.tag === 'string') {
    filter.tags = req.query.tag.trim().toLowerCase();
  }

  if (req.query.author && typeof req.query.author === 'string') {
    const author = await User.findOne({ username: req.query.author.toLowerCase() }).select('_id');
    if (!author) {
      return res.json({
        success: true,
        posts: [],
        pagination: { page, limit, total: 0, pages: 1 },
      });
    }
    filter.author = author._id;
  }

  const sortKey = String(req.query.sort || 'newest');
  let sortObj: Record<string, 1 | -1> = { publishedAt: -1, createdAt: -1 };
  if (sortKey === 'likes' || sortKey === 'most-liked') {
    sortObj = { likesCount: -1, publishedAt: -1 };
  } else if (sortKey === 'trending') {
    sortObj = { viewsCount: -1, likesCount: -1, commentsCount: -1 };
  } else if (sortKey === 'oldest') {
    sortObj = { publishedAt: 1, createdAt: 1 };
  }

  const [posts, total] = await Promise.all([
    Post.find(filter)
      .sort(sortObj)
      .skip(skip)
      .limit(limit)
      .populate('author', 'name username profileImage bio')
      .populate('category', 'name slug')
      .select('-content')
      .lean(),
    Post.countDocuments(filter),
  ]);

  const enriched = await attachUserFlags(posts, req.user?._id);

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

export const getFeaturedPosts = asyncHandler(async (req: AuthRequest, res: Response) => {
  let posts = await Post.find({ status: 'published', featured: true })
    .sort({ publishedAt: -1 })
    .limit(4)
    .populate('author', 'name username profileImage bio')
    .populate('category', 'name slug')
    .select('-content')
    .lean();

  if (posts.length === 0) {
    posts = await Post.find({ status: 'published' })
      .sort({ likesCount: -1, publishedAt: -1 })
      .limit(4)
      .populate('author', 'name username profileImage bio')
      .populate('category', 'name slug')
      .select('-content')
      .lean();
  }

  const enriched = await attachUserFlags(posts, req.user?._id);
  res.json({ success: true, posts: enriched });
});

export const getTrendingPosts = asyncHandler(async (req: AuthRequest, res: Response) => {
  const limit = Math.min(12, Math.max(1, parseInt(String(req.query.limit || '6'), 10) || 6));

  const posts = await Post.aggregate([
    { $match: { status: 'published' } },
    {
      $addFields: {
        trendingScore: {
          $add: [
            { $multiply: ['$likesCount', 3] },
            { $multiply: ['$commentsCount', 4] },
            { $multiply: ['$bookmarksCount', 2] },
            { $multiply: ['$viewsCount', 0.2] },
          ],
        },
      },
    },
    { $sort: { trendingScore: -1, publishedAt: -1 } },
    { $limit: limit },
    { $project: { content: 0 } },
    {
      $lookup: {
        from: 'users',
        localField: 'author',
        foreignField: '_id',
        as: 'author',
        pipeline: [{ $project: { name: 1, username: 1, profileImage: 1 } }],
      },
    },
    { $unwind: '$author' },
    {
      $lookup: {
        from: 'categories',
        localField: 'category',
        foreignField: '_id',
        as: 'category',
        pipeline: [{ $project: { name: 1, slug: 1 } }],
      },
    },
    { $unwind: '$category' },
  ]);

  const enriched = await attachUserFlags(posts, req.user?._id);
  res.json({ success: true, posts: enriched });
});

export const searchPosts = asyncHandler(async (req: AuthRequest, res: Response) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const limit = Math.min(30, Math.max(1, parseInt(String(req.query.limit || '9'), 10) || 9));
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = { status: 'published' };

  if (req.query.category && typeof req.query.category === 'string') {
    const cat = await Category.findOne({ slug: req.query.category.toLowerCase() }).select('_id');
    if (cat) filter.category = cat._id;
    else {
      return res.json({
        success: true,
        posts: [],
        popularTags: [],
        pagination: { page, limit, total: 0, pages: 1 },
      });
    }
  }

  if (req.query.tag && typeof req.query.tag === 'string') {
    filter.tags = req.query.tag.trim().toLowerCase();
  }

  if (q) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    const matchingAuthors = await User.find({
      $or: [{ name: regex }, { username: regex }],
    })
      .select('_id')
      .lean();

    filter.$or = [
      { title: regex },
      { excerpt: regex },
      { content: regex },
      { tags: regex },
      ...(matchingAuthors.length > 0
        ? [{ author: { $in: matchingAuthors.map((a) => a._id) } }]
        : []),
    ];
  }

  const sortKey = String(req.query.sort || 'newest');
  let sortObj: Record<string, 1 | -1> = { publishedAt: -1, createdAt: -1 };
  if (sortKey === 'likes' || sortKey === 'most-liked') {
    sortObj = { likesCount: -1, publishedAt: -1 };
  } else if (sortKey === 'trending') {
    sortObj = { viewsCount: -1, likesCount: -1, commentsCount: -1 };
  }

  const [posts, total, tagAgg] = await Promise.all([
    Post.find(filter)
      .sort(sortObj)
      .skip(skip)
      .limit(limit)
      .populate('author', 'name username profileImage bio')
      .populate('category', 'name slug')
      .select('-content')
      .lean(),
    Post.countDocuments(filter),
    Post.aggregate([
      { $match: { status: 'published' } },
      { $unwind: '$tags' },
      { $group: { _id: '$tags', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 12 },
    ]),
  ]);

  const enriched = await attachUserFlags(posts, req.user?._id);

  res.json({
    success: true,
    posts: enriched,
    popularTags: tagAgg.map((t) => ({ tag: t._id, count: t.count })),
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit) || 1,
    },
  });
});

export const getMyPosts = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!._id;
  const status = req.query.status;
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(String(req.query.limit || '20'), 10) || 20));
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = { author: userId };
  if (status === 'draft' || status === 'published') {
    filter.status = status;
  }

  const [posts, total, summaryAgg] = await Promise.all([
    Post.find(filter)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('category', 'name slug')
      .select('-content')
      .lean(),
    Post.countDocuments(filter),
    Post.aggregate([
      { $match: { author: userId } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          likes: { $sum: '$likesCount' },
          comments: { $sum: '$commentsCount' },
          views: { $sum: '$viewsCount' },
        },
      },
    ]),
  ]);

  const stats = {
    totalPosts: 0,
    publishedPosts: 0,
    draftPosts: 0,
    totalLikes: 0,
    totalComments: 0,
    totalViews: 0,
  };
  for (const row of summaryAgg) {
    stats.totalPosts += row.count;
    stats.totalLikes += row.likes;
    stats.totalComments += row.comments;
    stats.totalViews += row.views;
    if (row._id === 'published') stats.publishedPosts = row.count;
    if (row._id === 'draft') stats.draftPosts = row.count;
  }

  const bookmarksCount = await Bookmark.countDocuments({ user: userId });

  res.json({
    success: true,
    posts,
    stats: { ...stats, bookmarksCount },
    pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
  });
});

export const getPostByIdForEdit = asyncHandler(async (req: AuthRequest, res: Response) => {
  const post = await Post.findById(req.params.id).populate('category', 'name slug');
  if (!post) {
    throw new AppError('Article not found.', 404);
  }
  const isOwner = post.author.toString() === req.user!._id.toString();
  const isAdmin = req.user!.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new AppError('You do not have permission to edit this article.', 403);
  }
  res.json({ success: true, post });
});

export const getPostBySlug = asyncHandler(async (req: AuthRequest, res: Response) => {
  const post = await Post.findOne({ slug: req.params.slug.toLowerCase() })
    .populate('author', 'name username profileImage bio socialLinks createdAt')
    .populate('category', 'name slug description')
    .lean();

  if (!post) {
    throw new AppError('Article not found.', 404);
  }

  const authorId = (post.author as unknown as { _id: mongoose.Types.ObjectId })._id.toString();
  const isOwner = req.user && req.user._id.toString() === authorId;
  const isAdmin = req.user && req.user.role === 'admin';

  if (post.status === 'draft' && !isOwner && !isAdmin) {
    throw new AppError('Article not found.', 404);
  }

  if (post.status === 'published' && !isOwner) {
    Post.updateOne({ _id: post._id }, { $inc: { viewsCount: 1 } }).catch(() => undefined);
    post.viewsCount += 1;
  }

  const [isLiked, isBookmarked, relatedRaw] = await Promise.all([
    req.user ? Like.exists({ user: req.user._id, post: post._id }) : Promise.resolve(null),
    req.user ? Bookmark.exists({ user: req.user._id, post: post._id }) : Promise.resolve(null),
    Post.find({
      _id: { $ne: post._id },
      status: 'published',
      $or: [
        { category: (post.category as unknown as { _id: mongoose.Types.ObjectId })._id },
        ...(post.tags.length > 0 ? [{ tags: { $in: post.tags } }] : []),
      ],
    })
      .sort({ publishedAt: -1, likesCount: -1 })
      .limit(3)
      .populate('author', 'name username profileImage')
      .populate('category', 'name slug')
      .select('-content')
      .lean(),
  ]);

  res.json({
    success: true,
    post: {
      ...post,
      isLiked: Boolean(isLiked),
      isBookmarked: Boolean(isBookmarked),
    },
    relatedPosts: relatedRaw,
  });
});

export const createPost = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { title, excerpt, content, coverImage, category, tags, status } = req.body;

  const categoryDoc = mongoose.Types.ObjectId.isValid(category)
    ? await Category.findById(category)
    : await Category.findOne({ slug: category.toLowerCase() });

  if (!categoryDoc) {
    throw new AppError('Selected category does not exist.', 400);
  }

  const sanitizedTitle = sanitizePlainText(title);
  const sanitizedContent = sanitizeRichText(content);
  const slug = await resolveUniqueSlug(sanitizedTitle);
  const normalizedTags: string[] = Array.from(
    new Set<string>(
      (Array.isArray(tags) ? tags : [])
        .map((t: string) => sanitizePlainText(t).toLowerCase())
        .filter(Boolean)
    )
  ).slice(0, 8);
  const finalExcerpt = excerpt ? sanitizePlainText(excerpt) : generateExcerpt(sanitizedContent);
  const readingTime = calculateReadingTime(sanitizedContent);

  const post = await Post.create({
    title: sanitizedTitle,
    slug,
    excerpt: finalExcerpt,
    content: sanitizedContent,
    coverImage: coverImage || '',
    author: req.user!._id,
    category: categoryDoc._id,
    tags: normalizedTags,
    status: status || 'draft',
    readingTime,
    publishedAt: status === 'published' ? new Date() : null,
  });

  await post.populate([
    { path: 'author', select: 'name username profileImage' },
    { path: 'category', select: 'name slug' },
  ]);

  res.status(201).json({
    success: true,
    message: status === 'published' ? 'Article published!' : 'Draft saved.',
    post,
  });
});

export const updatePost = asyncHandler(async (req: AuthRequest, res: Response) => {
  const post = await Post.findById(req.params.id);
  if (!post) {
    throw new AppError('Article not found.', 404);
  }

  const isOwner = post.author.toString() === req.user!._id.toString();
  const isAdmin = req.user!.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new AppError('You do not have permission to edit this article.', 403);
  }

  const { title, excerpt, content, coverImage, category, tags, status } = req.body;

  if (title !== undefined) {
    const cleanTitle = sanitizePlainText(title);
    if (cleanTitle !== post.title) {
      post.title = cleanTitle;
      if (post.status === 'draft') {
        post.slug = await resolveUniqueSlug(cleanTitle, post._id);
      }
    }
  }

  if (content !== undefined) {
    post.content = sanitizeRichText(content);
    post.readingTime = calculateReadingTime(post.content);
  }

  if (excerpt !== undefined) {
    post.excerpt = excerpt ? sanitizePlainText(excerpt) : generateExcerpt(post.content);
  }

  if (coverImage !== undefined) {
    post.coverImage = coverImage;
  }

  if (category !== undefined) {
    const categoryDoc = mongoose.Types.ObjectId.isValid(category)
      ? await Category.findById(category)
      : await Category.findOne({ slug: category.toLowerCase() });
    if (!categoryDoc) {
      throw new AppError('Selected category does not exist.', 400);
    }
    post.category = categoryDoc._id;
  }

  if (tags !== undefined) {
    post.tags = Array.from(
      new Set<string>(
        (Array.isArray(tags) ? tags : [])
          .map((t: string) => sanitizePlainText(t).toLowerCase())
          .filter(Boolean)
      )
    ).slice(0, 8);
  }

  if (status !== undefined) {
    if (status === 'published' && post.status === 'draft' && !post.publishedAt) {
      post.publishedAt = new Date();
    }
    post.status = status;
  }

  await post.save();
  await post.populate([
    { path: 'author', select: 'name username profileImage' },
    { path: 'category', select: 'name slug' },
  ]);

  res.json({
    success: true,
    message: post.status === 'published' ? 'Article updated and published.' : 'Draft updated.',
    post,
  });
});

export const deletePost = asyncHandler(async (req: AuthRequest, res: Response) => {
  const post = await Post.findById(req.params.id);
  if (!post) {
    throw new AppError('Article not found.', 404);
  }

  const isOwner = post.author.toString() === req.user!._id.toString();
  const isAdmin = req.user!.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new AppError('You do not have permission to delete this article.', 403);
  }

  await Promise.all([
    Comment.deleteMany({ post: post._id }),
    Like.deleteMany({ post: post._id }),
    Bookmark.deleteMany({ post: post._id }),
    post.deleteOne(),
  ]);

  res.json({ success: true, message: 'Article deleted successfully.' });
});

export const uploadImage = asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.file) {
    throw new AppError('Please select an image file to upload.', 400);
  }
  const uploaded = await storeImage(req.file, 'writely/articles');
  res.status(201).json({
    success: true,
    url: uploaded.url,
    storage: uploaded.storage,
  });
});
