import { Request, Response } from 'express';
import { User } from '../models/User';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { signToken, setAuthCookie, clearAuthCookie } from '../utils/jwt';
import { AuthRequest } from '../middleware/auth';
import { sanitizePlainText } from '../utils/sanitize';

export const register = asyncHandler(async (req: Request, res: Response) => {
  const { name, username, email, password } = req.body;

  const existing = await User.findOne({ $or: [{ email }, { username }] });
  if (existing) {
    const field = existing.email === email ? 'email address' : 'username';
    throw new AppError(`An account with this ${field} already exists.`, 409);
  }

  const user = await User.create({
    name: sanitizePlainText(name),
    username,
    email,
    password,
    role: 'user', // Never trust role from request body
    status: 'active',
  });

  const token = signToken({ userId: user._id.toString(), role: user.role });
  setAuthCookie(res, token);

  res.status(201).json({
    success: true,
    message: 'Welcome to Writely! Your account has been created.',
    user: user.toJSON(),
  });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (user.status === 'suspended') {
    throw new AppError('Your account has been suspended. Please contact an administrator.', 403);
  }

  const token = signToken({ userId: user._id.toString(), role: user.role });
  setAuthCookie(res, token);

  res.json({
    success: true,
    message: 'Logged in successfully.',
    user: user.toJSON(),
  });
});

export const logout = asyncHandler(async (_req: Request, res: Response) => {
  clearAuthCookie(res);
  res.json({ success: true, message: 'Logged out successfully.' });
});

export const getMe = asyncHandler(async (req: AuthRequest, res: Response) => {
  res.json({
    success: true,
    user: req.user?.toJSON(),
  });
});
