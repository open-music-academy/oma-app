import { cn } from 'cn';
import React from 'react';
import type { ReactNode } from 'react';

/*
 * A row of steps with the props of antd's Steps that the application uses (Phase 5, step 11): small steps with their
 * own icons and the titles under the icons (antd's `labelPlacement="vertical"`, `size="small"`), joined by lines; the
 * icons and the lines of finished steps in the primary color, those of waiting steps light gray.
 */

type StepStatus = 'wait' | 'process' | 'finish' | 'error';

export type StepItem = { title?: ReactNode; icon?: ReactNode; status?: StepStatus };

type StepsProps = {
  items?: StepItem[];
  labelPlacement?: 'vertical';
  size?: 'small';
  className?: string;
};

const ICON_COLORS = {
  wait: 'text-disabled',
  process: 'text-primary',
  finish: 'text-primary',
  error: 'text-destructive'
};

const NO_ITEMS: StepItem[] = [];

function Steps({ items = NO_ITEMS, className }: StepsProps) {
  return (
    <div
      data-slot="steps"
      className={cn('flex w-full text-start text-[0px] leading-[1.57] text-foreground', className)}
    >
      {items.map((item, index) => {
        const status = item.status ?? 'wait';
        const isLast = index === items.length - 1;
        return (
          <div
            key={index}
            data-slot="steps-item"
            data-status={status}
            className={cn('relative inline-block overflow-visible align-top', isLast ? 'flex-none' : 'flex-1')}
          >
            {!isLast && (
              <div
                className={cn(
                  'absolute start-0 top-1.5 ms-14 w-full -translate-y-1/2 px-6',
                  'after:inline-block after:h-px after:w-full after:rounded-[1px] after:content-[""] after:transition-[background] after:duration-300',
                  status === 'finish' ? 'after:bg-primary' : 'after:bg-[rgba(25,25,25,0.1)]'
                )}
              />
            )}
            <div
              data-slot-content
              className="ms-[46px] me-2 inline-block text-center align-top text-[13.5px] transition-colors duration-300"
            >
              <span className={cn('relative top-0 text-xl leading-5', ICON_COLORS[status])}>{item.icon}</span>
            </div>
            <div className="mt-3 block w-28 text-center align-top">
              <div data-slot-content className="relative inline-block text-sm leading-5 text-foreground">
                {item.title}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export { Steps };
