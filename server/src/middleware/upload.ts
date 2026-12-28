import multer from 'multer';
import path from 'path';
import fs from 'fs';
import os from 'os';
import crypto from 'crypto';
import { Request } from 'express';
import { env } from '../config/env';
import { cloudinary } from '../config/cloudinary';
import { AppError } from '../utils/AppError';

const IS_VERCEL = Boolean(process.env.VERCEL);
export const UPLOAD_DIR = IS_VERCEL
  ? path.join(os.tmpdir(), 'writely-uploads')
  : path.resolve(__dirname, '../../uploads');

try {
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
} catch {
  // Ignore read-only filesystem errors in serverless environments
}

const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const storage = multer.memoryStorage();

export const uploadImageMiddleware = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  },
  fileFilter: (_req: Request, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      cb(new Error('Only image files (JPEG, PNG, WebP, GIF) are allowed.'));
      return;
    }
    cb(null, true);
  },
});

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

export async function storeImage(
  file: Express.Multer.File,
  folder = 'writely'
): Promise<{ url: string; storage: 'cloudinary' | 'local' }> {
  if (env.HAS_CLOUDINARY) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
          transformation: [{ quality: 'auto', fetch_format: 'auto' }],
        },
        (error, result) => {
          if (error || !result) {
            return reject(error || new Error('Cloudinary upload failed'));
          }
          resolve({ url: result.secure_url, storage: 'cloudinary' });
        }
      );
      stream.end(file.buffer);
    });
  }

  if (IS_VERCEL) {
    // Vercel serverless disk is ephemeral — embed as data URI or require Cloudinary
    throw new AppError(
      'Image uploads on Vercel require Cloudinary credentials (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) — or paste an image URL directly.',
      503
    );
  }

  // Zero-config local disk fallback served via /uploads
  const ext = MIME_TO_EXT[file.mimetype] || '.jpg';
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  const fullPath = path.join(UPLOAD_DIR, filename);
  await fs.promises.writeFile(fullPath, file.buffer);
  return { url: `/uploads/${filename}`, storage: 'local' };
}
