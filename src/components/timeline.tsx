import { cn } from 'cn';
import React from 'react';
import type { ReactNode } from 'react';

/*
 * A vertical timeline with the props of antd's Timeline that the application uses (Phase 5, step 11): items with a
 * custom dot (or antd's blue circle), content and an optional label. With labels, the line runs down the middle, the
 * labels on its left and the contents on its right (antd's "label" layout); labelWidth="narrow" puts the line after a
 * 140px label column instead and hides the labels on phones (the dashboard's activities). The parts are marked with data-slot
 * (timeline, timeline-item, timeline-item-label, timeline-item-tail, timeline-item-head, timeline-item-content) for
 * the application's styles, and the last item with data-last.
 */

export type TimelineItem = {
  key?: string;
  label?: ReactNode;
  dot?: ReactNode;
  children?: ReactNode;
  className?: string;
};

type TimelineProps = {
  items?: TimelineItem[];
  mode?: 'left';
  labelWidth?: 'half' | 'narrow';
  className?: string;
};

const NO_ITEMS: TimelineItem[] = [];

function Timeline({ items = NO_ITEMS, labelWidth = 'half', className }: TimelineProps) {
  const hasLabel = items.some(item => !!item.label);
  const narrow = hasLabel && labelWidth === 'narrow';
  return (
    <ol data-slot="timeline" className={cn('m-0 list-none p-0 text-sm text-foreground', className)}>
      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        return (
          <li
            key={item.key ?? index}
            data-slot="timeline-item"
            data-last={isLast ? '' : undefined}
            className={cn('relative m-0 list-none pb-5 text-sm', item.className)}
          >
            {!!item.label && (
              <div
                data-slot="timeline-item-label"
                data-slot-content
                className={cn(
                  'absolute top-[-6.835px] w-[calc(50%-12px)] text-end',
                  narrow && 'w-[140px] phone:hidden'
                )}
              >
                {item.label}
              </div>
            )}
            {!isLast && (
              <div
                data-slot="timeline-item-tail"
                className={cn(
                  'absolute top-2.5 h-[calc(100%-10px)] border-s-2 border-[rgba(25,25,25,0.1)]',
                  hasLabel ? 'start-1/2' : 'start-1',
                  narrow && 'start-[170px] phone:start-0'
                )}
              />
            )}
            <div
              data-slot="timeline-item-head"
              data-slot-content
              className={cn(
                'absolute bg-white',
                item.dot
                  ? 'top-[5px] -translate-x-1/2 -translate-y-1/2 py-1 text-center leading-none'
                  : 'size-2.5 rounded-full border-3 border-primary text-primary',
                item.dot && (hasLabel ? 'start-1/2 ms-px' : 'start-[5px]'),
                !item.dot && (hasLabel ? 'start-1/2 -ms-1' : 'start-0'),
                narrow && 'start-[170px] phone:start-0'
              )}
            >
              {item.dot}
            </div>
            <div
              data-slot="timeline-item-content"
              data-slot-content
              className={cn(
                'relative top-[-7.835px] ms-[26px] break-words',
                hasLabel && 'start-[calc(50%-4px)] w-[calc(50%-12px)] text-start',
                narrow && 'start-[170px] w-4/5 phone:start-0',
                isLast && 'min-h-12'
              )}
            >
              {item.children}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export { Timeline };
