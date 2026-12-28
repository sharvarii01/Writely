import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';
import { verifyToken } from '../utils/jwt';
import { User, IUser } from '../models/User';
import { AppError } from '../utils/AppError';

export interface AuthRequest extends Request {
  user?: IUser;
}

function extractToken(req: Request): string | null {
  const cookieToken = req.cookies?.[env.COOKIE_NAME];
  if (cookieToken && typeof cookieToken === 'string') return cookieToken;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export async function requireAuth(req: AuthRequest, _res: Response, next: NextFunction) {
  try {
    const token = extractToken(req);
    if (!token) {
      return next(new AppError('Authentication required. Please log in.', 401));
    }

    const decoded = verifyToken(token);
    const user = await User.findById(decoded.userId);
    if (!user) {
      return next(new AppError('Account not found. Please log in again.', 401));
    }
    if (user.status === 'suspended') {
      return next(new AppError('Your account has been suspended. Contact support.', 403));
    }

    req.user = user;
    next();
  } catch {
    next(new AppError('Invalid or expired session. Please log in again.', 401));
  }
}

export async function optionalAuth(req: AuthRequest, _res: Response, next: NextFunction) {
  try {
    const token = extractToken(req);
    if (!token) return next();

    const decoded = verifyToken(token);
    const user = await User.findById(decoded.userId);
    if (user && user.status === 'active') {
      req.user = user;
    }
  } catch {
    // Ignore invalid optional tokens
  }
  next();
}

export function requireAdmin(req: AuthRequest, _res: Response, next: NextFunction) {
  if (!req.user) {
    return next(new AppError('Authentication required.', 401));
  }
  if (req.user.role !== 'admin') {
    return next(new AppError('Administrator access required.', 403));
  }
  next();
}
