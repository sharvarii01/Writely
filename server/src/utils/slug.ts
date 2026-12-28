import slugify from 'slugify';
import crypto from 'crypto';

export function createSlug(input: string, withSuffix = false): string {
  const base = slugify(input, { lower: true, strict: true, trim: true }) || 'untitled';
  if (!withSuffix) return base;
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base}-${suffix}`;
}
