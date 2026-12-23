import React from 'react';
import { cn } from 'cn';
import type { CSSProperties, ReactNode } from 'react';
import { Separator } from './ui/separator.tsx';

type DividerProps = {
  // A title in the line
  children?: ReactNode;
  // The title in the normal text style instead of a heading
  plain?: boolean;
  // Where the title sits
  orientation?: 'left' | 'center' | 'right';
  className?: string;
  style?: CSSProperties;
};

// With the separator's own variant, so that they replace its full width (data-horizontal:w-full would win otherwise)
const LINE_WIDTHS = {
  left: ['data-horizontal:w-[5%]', 'data-horizontal:w-[95%]'],
  center: ['data-horizontal:w-1/2', 'data-horizontal:w-1/2'],
  right: ['data-horizontal:w-[95%]', 'data-horizontal:w-[5%]']
};

// A horizontal line between parts of a page, optionally with a title in it; in place of antd's Divider (Phase 5,
// step 5), with its margins, line color and title styles.
export function Divider({ children, plain = false, orientation = 'center', className, style }: DividerProps) {
  if (!children) {
    return <Separator className={cn('my-6 bg-black/6', className)} style={style} />;
  }

  const [before, after] = LINE_WIDTHS[orientation];
  return (
    <div
      role="separator"
      className={cn(
        'my-4 flex items-center whitespace-nowrap text-center text-foreground',
        plain ? 'font-normal text-sm' : 'font-medium text-lg',
        className
      )}
      style={style}
    >
      <Separator className={cn('shrink bg-black/6', before)} />
      <span className="inline-block px-[1em]">{children}</span>
      <Separator className={cn('shrink bg-black/6', after)} />
    </div>
  );
}
