import * as React from 'react';
import * as AvatarPrimitive from '@radix-ui/react-avatar';
import { cn, getInitials, resolveImageUrl } from '@/utils/helpers';

interface UserAvatarProps {
  src?: string;
  name?: string;
  className?: string;
}

export function UserAvatar({ src, name, className }: UserAvatarProps) {
  return (
    <AvatarPrimitive.Root
      className={cn(
        'relative flex h-9 w-9 shrink-0 overflow-hidden rounded-full border border-border bg-secondary',
        className
      )}
    >
      {src ? (
        <AvatarPrimitive.Image
          src={resolveImageUrl(src)}
          alt={name || 'User avatar'}
          className="aspect-square h-full w-full object-cover"
        />
      ) : null}
      <AvatarPrimitive.Fallback className="flex h-full w-full items-center justify-center bg-primary/10 text-xs font-semibold text-primary">
        {getInitials(name)}
      </AvatarPrimitive.Fallback>
    </AvatarPrimitive.Root>
  );
}
