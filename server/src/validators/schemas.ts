import { z } from 'zod';

const optionalUrl = z
  .string()
  .trim()
  .refine(
    (val) => val === '' || /^https?:\/\//i.test(val) || val.startsWith('/uploads/'),
    'Must be a valid http(s) URL'
  )
  .optional();

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
    username: z
      .string()
      .trim()
      .toLowerCase()
      .regex(
        /^[a-z0-9_.-]{3,30}$/,
        'Username must be 3-30 characters using letters, numbers, _, ., or -'
      ),
    email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters').max(128),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80).optional(),
  bio: z.string().trim().max(320, 'Bio cannot exceed 320 characters').optional(),
  profileImage: optionalUrl,
  socialLinks: z
    .object({
      website: optionalUrl,
      twitter: optionalUrl,
      github: optionalUrl,
      linkedin: optionalUrl,
    })
    .optional(),
});

export const createCategorySchema = z.object({
  name: z.string().trim().min(2, 'Category name must be at least 2 characters').max(40),
  description: z.string().trim().max(240).optional().default(''),
});

export const updateCategorySchema = z.object({
  name: z.string().trim().min(2).max(40).optional(),
  description: z.string().trim().max(240).optional(),
});

export const createPostSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(160),
  excerpt: z.string().trim().max(320).optional().default(''),
  content: z.string().min(10, 'Article content must be at least 10 characters'),
  coverImage: optionalUrl.default(''),
  category: z.string().min(1, 'Category is required'),
  tags: z
    .array(z.string().trim().min(1).max(30))
    .max(8, 'You can add up to 8 tags')
    .optional()
    .default([]),
  status: z.enum(['draft', 'published']).optional().default('draft'),
});

export const updatePostSchema = z.object({
  title: z.string().trim().min(3).max(160).optional(),
  excerpt: z.string().trim().max(320).optional(),
  content: z.string().min(10).optional(),
  coverImage: optionalUrl,
  category: z.string().min(1).optional(),
  tags: z.array(z.string().trim().min(1).max(30)).max(8).optional(),
  status: z.enum(['draft', 'published']).optional(),
});

export const commentSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, 'Comment cannot be empty')
    .max(2000, 'Comment cannot exceed 2000 characters'),
});

export const reportCommentSchema = z.object({
  reason: z.string().trim().max(300).optional().default('Inappropriate content'),
});

export const updateUserStatusSchema = z.object({
  status: z.enum(['active', 'suspended']),
});

export const toggleFeaturedSchema = z.object({
  featured: z.boolean(),
});
