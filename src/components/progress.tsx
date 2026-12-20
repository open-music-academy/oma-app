import { cn } from 'cn';
import React from 'react';

/*
 * A progress bar with the props of antd's line Progress that the application uses (Phase 5, step 11): 8 px high (6 px
 * small) and rounded, in the primary color, red for status "exception", green at 100 % (as in antd); `showInfo` adds
 * the percentage after the bar. The bar is marked with data-slot="progress" for the application's styles.
 */

type ProgressProps = {
  percent?: number;
  status?: 'normal' | 'exception' | 'success' | 'active';
  showInfo?: boolean;
  size?: 'default' | 'small';
  strokeColor?: string;
  strokeLinecap?: 'round' | 'square';
  className?: string;
};

function Progress({
  percent = 0,
  status,
  showInfo = true,
  size = 'default',
  strokeColor,
  strokeLinecap = 'round',
  className
}: ProgressProps) {
  const value = Math.max(0, Math.min(100, percent));
  const effectiveStatus = status !== 'exception' && value >= 100 ? 'success' : status;
  const STATUS_COLORS: Record<string, string> = { exception: 'var(--oma-error)', success: 'var(--oma-success)' };
  const color = strokeColor ?? STATUS_COLORS[effectiveStatus ?? ''] ?? 'var(--oma-primary)';
  const radius = strokeLinecap === 'square' ? 'rounded-none' : 'rounded-full';
  return (
    <div
      data-slot="progress"
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn('relative inline-block w-full', size === 'small' ? 'text-[13.5px]' : 'text-sm', className)}
    >
      <div className="inline-flex w-full items-center">
        <div className={cn('relative inline-block w-full flex-1 overflow-hidden bg-black/6 align-middle', radius)}>
          <div
            className={cn('relative transition-all duration-300', radius)}
            style={{ width: `${value}%`, height: size === 'small' ? 6 : 8, background: color }}
          />
        </div>
        {!!showInfo && (
          <span className="ms-2 inline-block w-[2em] text-start align-middle leading-none whitespace-nowrap">
            {Math.round(value)}%
          </span>
        )}
      </div>
    </div>
  );
}

export { Progress };
