import { Link } from 'react-router-dom';
import { cn } from '@/utils/helpers';

interface LogoProps {
  className?: string;
  showTagline?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function Logo({ className, showTagline = false, size = 'md' }: LogoProps) {
  const sizes = {
    sm: 'text-xl',
    md: 'text-2xl',
    lg: 'text-3xl',
  };

  return (
    <Link to="/" className={cn('inline-flex flex-col leading-none group', className)}>
      <span
        className={cn(
          'font-serif font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary',
          sizes[size]
        )}
      >
        Writely
        <span className="text-primary italic">.</span>
      </span>
      {showTagline && (
        <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
          Your Words. Your World.
        </span>
      )}
    </Link>
  );
}
