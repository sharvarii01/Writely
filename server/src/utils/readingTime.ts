import { stripHtml } from './sanitize';

const WORDS_PER_MINUTE = 225;

export function calculateReadingTime(htmlContent: string): number {
  const text = stripHtml(htmlContent);
  if (!text) return 1;
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}

export function generateExcerpt(htmlContent: string, maxLength = 180): string {
  const text = stripHtml(htmlContent);
  if (text.length <= maxLength) return text;
  const truncated = text.slice(0, maxLength);
  const lastSpace = truncated.lastIndexOf(' ');
  return `${(lastSpace > 0 ? truncated.slice(0, lastSpace) : truncated).trim()}...`;
}
