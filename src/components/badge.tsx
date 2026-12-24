import { cn } from 'cn';
import React from 'react';
import type { ComponentProps, CSSProperties, ReactNode } from 'react';

/*
 * A badge with the props of antd's Badge that the application uses (Phase 5, step 11): a count or a dot in the error
 * color, at the top right corner of its children (moved by `offset`, as in antd) or on its own. As in antd, a count of
 * 0 shows nothing, a number above 99 shows "99+", and `style` applies to the count. The count is marked with
 * data-slot="badge-count" for the application's styles. A small count has the application's extra small text size
 * (antd's had the normal one). antd's rolling digits are left out. Other props and the ref go
 * to the outer element, so that the badge can be the trigger of a tooltip.
 */

type BadgeProps = Omit<ComponentProps<'span'>, 'children' | 'style'> & {
  children?: ReactNode;
  count?: ReactNode;
  dot?: boolean;
  size?: 'default' | 'small';
  offset?: [number | string, number | string];
  overflowCount?: number;
  className?: string;
  style?: CSSProperties;
};

function Badge({
  children,
  count,
  dot = false,
  size = 'default',
  offset,
  overflowCount = 99,
  className,
  style,
  ...rest
}: BadgeProps) {
  const isZero = count === 0 || count === '0' || count === null || count === undefined || count === '';
  const displayCount = typeof count === 'number' && count > overflowCount ? `${overflowCount}+` : count;
  const hasChildren = children !== undefined && children !== null;

  const offsetStyle: CSSProperties = offset
    ? { marginTop: offset[1], right: -Number.parseInt(String(offset[0]), 10) }
    : {};

  const position = hasChildren ? 'absolute top-0 end-0 translate-x-1/2 -translate-y-1/2 origin-top-right' : 'relative';

  let indicator: ReactNode = null;
  if (!isZero && dot) {
    indicator = (
      <sup
        data-slot="badge-dot"
        className={cn(position, 'size-[6.75px] min-w-[6.75px] rounded-full bg-destructive shadow-[0_0_0_1px_#fff]')}
        style={{ ...offsetStyle, ...style }}
      />
    );
  } else if (!isZero) {
    const isMultipleWords = String(displayCount).length > 1;
    indicator = (
      <sup
        data-slot="badge-count"
        className={cn(
          position,
          'inline-flex justify-center bg-destructive font-normal whitespace-nowrap text-white shadow-[0_0_0_1px_#fff] transition-[background]',
          size === 'small'
            ? 'h-[15.5px] min-w-[15.5px] rounded-[7.75px] text-(length:--oma-font-size-xs) leading-[15.5px]'
            : 'h-[22px] min-w-[22px] rounded-[11px] text-[13.5px] leading-[22px]',
          isMultipleWords && 'px-2',
          !hasChildren && 'block'
        )}
        style={{ ...offsetStyle, ...style }}
      >
        {displayCount}
      </sup>
    );
  }

  return (
    <span
      {...rest}
      data-slot="badge"
      data-slot-content
      className={cn('relative inline-block w-fit leading-none', !hasChildren && 'align-middle', className)}
    >
      {children}
      {indicator}
    </span>
  );
}

export { Badge };
