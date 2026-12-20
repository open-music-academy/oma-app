import { cn } from 'cn';
import React from 'react';

/*
 * A round or square picture of a user with the props of antd's Avatar that the application uses (Phase 5, step 11),
 * in antd's sizes (default 32 px, small 24, large 40, or a number of pixels).
 */

type AvatarProps = {
  src?: string;
  alt?: string;
  shape?: 'circle' | 'square';
  size?: 'small' | 'default' | 'large' | number;
  className?: string;
};

const SIZES = { small: 24, default: 32, large: 40 };

function Avatar({ src, alt, shape = 'circle', size = 'default', className }: AvatarProps) {
  const pixels = typeof size === 'number' ? size : SIZES[size];
  return (
    <span
      data-slot="avatar"
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden border border-transparent text-center align-middle whitespace-nowrap text-white',
        src ? 'bg-transparent' : 'bg-black/25',
        shape === 'circle' ? 'rounded-full' : 'rounded-lg',
        className
      )}
      style={{ width: pixels, height: pixels, lineHeight: `${pixels}px` }}
    >
      {!!src && <img src={src} alt={alt} className="block size-full object-cover" />}
    </span>
  );
}

export { Avatar };
