import React, { useEffect, useState } from 'react';
import { cn } from 'cn';
import type { ReactNode } from 'react';
import { Spinner } from './ui/spinner.tsx';

// antd's sizes of the loading indicator: 14, 20 and 32 px
const SIZES = { small: 'size-3.5', default: 'size-5', large: 'size-8' };

type SpinProps = {
  size?: keyof typeof SIZES;
  spinning?: boolean;
  // Shows the indicator only if loading takes longer than this (ms), so that short loads don't flicker
  delay?: number;
  // A text under the indicator, shown over content only
  tip?: ReactNode;
  className?: string;
  // Content to cover while loading: it is dimmed and cannot be used
  children?: ReactNode;
};

function useDelayedFlag(value: boolean, delay: number) {
  const [delayedValue, setDelayedValue] = useState(value && !delay);

  useEffect(() => {
    if (!value || !delay) {
      setDelayedValue(value);
      return undefined;
    }
    const timeout = setTimeout(() => setDelayedValue(true), delay);
    return () => clearTimeout(timeout);
  }, [value, delay]);

  return delayedValue;
}

/*
 * A loading indicator, alone or over content, in place of antd's Spin (Phase 5, step 7): shadcn/ui's Spinner in
 * antd's sizes. Over content, as antd does it, the content is dimmed and the indicator and its tip are centered on
 * it.
 */
export function Spin({ size = 'default', spinning = true, delay = 0, tip, className, children }: SpinProps) {
  const isVisible = useDelayedFlag(spinning, delay);
  const spinner = <Spinner className={SIZES[size]} />;

  if (children === undefined) {
    return isVisible ? <div className={cn('inline-flex', className)}>{spinner}</div> : null;
  }

  return (
    <div className={cn('relative', className)} aria-busy={isVisible}>
      {!!isVisible && (
        <div className="absolute inset-0 z-4 flex max-h-[400px] flex-col items-center justify-center gap-2">
          {spinner}
          {!!tip && <div className="text-sm text-primary [text-shadow:0_1px_2px_#fff]">{tip}</div>}
        </div>
      )}
      <div className={cn(isVisible && 'pointer-events-none opacity-50 select-none')}>{children}</div>
    </div>
  );
}
