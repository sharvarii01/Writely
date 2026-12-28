import { Request, Response } from 'express';
import { Category } from '../models/Category';
import { Post } from '../models/Post';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { createSlug } from '../utils/slug';
import { sanitizePlainText } from '../utils/sanitize';

export const getCategories = asyncHandler(async (_req: Request, res: Response) => {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ name: 1 }).lean(),
    Post.aggregate([
      { $match: { status: 'published' } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map<string, number>();
  for (const row of counts) {
    if (row._id) countMap.set(row._id.toString(), row.count);
  }

  const result = categories.map((cat) => ({
    ...cat,
    postsCount: countMap.get(cat._id.toString()) || 0,
  }));

  res.json({ success: true, categories: result });
});

export const getCategoryBySlug = asyncHandler(async (req: Request, res: Response) => {
  const category = await Category.findOne({ slug: req.params.slug.toLowerCase() }).lean();
  if (!category) {
    throw new AppError('Category not found.', 404);
  }
  const postsCount = await Post.countDocuments({ category: category._id, status: 'published' });
  res.json({ success: true, category: { ...category, postsCount } });
});

export const createCategory = asyncHandler(async (req: Request, res: Response) => {
  const name = sanitizePlainText(req.body.name);
  const description = sanitizePlainText(req.body.description || '');
  const slug = createSlug(name);

  const existing = await Category.findOne({ $or: [{ slug }, { name }] });
  if (existing) {
    throw new AppError('A category with this name already exists.', 409);
  }

  const category = await Category.create({ name, slug, description });
  res.status(201).json({
    success: true,
    message: 'Category created successfully.',
    category,
  });
});

export const updateCategory = asyncHandler(async (req: Request, res: Response) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new AppError('Category not found.', 404);
  }

  if (req.body.name !== undefined) {
    const name = sanitizePlainText(req.body.name);
    const slug = createSlug(name);
    const conflict = await Category.findOne({
      _id: { $ne: category._id },
      $or: [{ slug }, { name }],
    });
    if (conflict) {
      throw new AppError('Another category with this name already exists.', 409);
    }
    category.name = name;
    category.slug = slug;
  }

  if (req.body.description !== undefined) {
    category.description = sanitizePlainText(req.body.description);
  }

  await category.save();
  res.json({
    success: true,
    message: 'Category updated successfully.',
    category,
  });
});

export const deleteCategory = asyncHandler(async (req: Request, res: Response) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new AppError('Category not found.', 404);
  }

  const postCount = await Post.countDocuments({ category: category._id });
  if (postCount > 0) {
    throw new AppError(
      `Cannot delete category with ${postCount} assigned article(s). Reassign or remove them first.`,
      400
    );
  }

  await category.deleteOne();
  res.json({ success: true, message: 'Category deleted successfully.' });
});
