import { cn } from 'cn';
import React from 'react';
import type { ReactNode } from 'react';

type ButtonGroupProps = {
  className?: string;
  children: ReactNode;
};

/*
 * Buttons joined into one control, such as a split button (a main action and a button for its options): the
 * buttons stand 1 px apart, and only the outer corners of the group are rounded, as in antd's compact buttons
 * (step 15, D-071). A disabled button with a tooltip is wrapped in a span (see `Tooltip`); the corners of the button
 * inside it are squared, too.
 */
export function ButtonGroup({ className, children }: ButtonGroupProps) {
  return (
    <div
      role="group"
      data-slot="button-group"
      className={cn(
        'inline-flex items-center gap-px',
        '[&>:not(:first-child)]:rounded-s-none [&>:not(:first-child)_button]:rounded-s-none',
        '[&>:not(:last-child)]:rounded-e-none [&>:not(:last-child)_button]:rounded-e-none',
        className
      )}
    >
      {children}
    </div>
  );
}
