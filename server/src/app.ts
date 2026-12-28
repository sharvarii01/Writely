import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { env } from './config/env';
import { apiLimiter } from './middleware/rateLimit';
import { sanitizeRequestKeys, notFoundHandler, errorHandler } from './middleware/errorHandler';
import { UPLOAD_DIR } from './middleware/upload';

import authRoutes from './routes/auth.routes';
import userRoutes from './routes/user.routes';
import categoryRoutes from './routes/category.routes';
import postRoutes from './routes/post.routes';
import commentRoutes from './routes/comment.routes';
import bookmarkRoutes from './routes/bookmark.routes';
import adminRoutes from './routes/admin.routes';

const app = express();

app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

const allowedOrigins = env.CLIENT_URL.split(',').map((o) => o.trim());
app.use(
  cors({
    origin: (origin, callback) => {
      const isVercelOrigin = Boolean(
        origin &&
          (origin.endsWith('.vercel.app') ||
            (process.env.VERCEL_URL && origin === `https://${process.env.VERCEL_URL}`))
      );
      if (!origin || allowedOrigins.includes(origin) || isVercelOrigin || !env.IS_PROD) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  })
);

app.use(cookieParser());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(sanitizeRequestKeys);

if (!env.IS_PROD) {
  app.use(morgan('dev'));
}

// Serve local uploaded images when Cloudinary isn't configured
app.use('/uploads', express.static(UPLOAD_DIR));

app.use('/api', apiLimiter);

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'Writely API',
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/bookmarks', bookmarkRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
