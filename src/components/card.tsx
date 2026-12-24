import { cn } from 'cn';
import React from 'react';
import type { CSSProperties, ReactNode } from 'react';

/*
 * A card with the props of antd's Card that the application uses (Phase 5, step 11), in antd's look: a white box with
 * a light border, an optional title row and a row of actions at the bottom, divided into equal parts. The parts are
 * marked with data-slot (card, card-head, card-title, card-body, card-actions) for the application's styles.
 * The variant `tile` is the application's own: the document, room and user cards, with the content padding in the head
 * and body and the actions centered in their parts.
 */

type CardProps = {
  title?: ReactNode;
  actions?: ReactNode[];
  size?: 'default' | 'small';
  variant?: 'default' | 'tile';
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  styles?: { body?: CSSProperties };
};

function Card({
  title,
  actions,
  size = 'default',
  variant = 'default',
  children,
  className,
  style,
  styles
}: CardProps) {
  const isSmall = size === 'small';
  const isTile = variant === 'tile';
  return (
    <div
      data-slot="card"
      className={cn('relative rounded-[10px] border border-border-light bg-white text-sm text-foreground', className)}
      style={style}
    >
      {!!title && (
        <div
          data-slot="card-head"
          className={cn(
            '-mb-px flex flex-col justify-center rounded-t-[10px] border-b border-border-light font-medium',
            isSmall ? 'min-h-[40.335px] px-3 text-sm' : 'min-h-[57.28px] px-6 text-[17.5px]',
            isTile && 'px-(--oma-content-padding)'
          )}
        >
          <div className="flex w-full items-center">
            <div data-slot="card-title" data-slot-content className="inline-block flex-1 truncate">
              {title}
            </div>
          </div>
        </div>
      )}
      <div
        data-slot="card-body"
        data-slot-content
        className={cn('rounded-b-[10px]', isSmall ? 'p-3' : 'p-6', isTile && 'p-(--oma-content-padding)')}
        style={styles?.body}
      >
        {children}
      </div>
      {!!actions?.length && (
        <ul
          data-slot="card-actions"
          className="m-0 flex list-none rounded-b-[10px] border-t border-border-light bg-white p-0"
        >
          {actions.map((action, index) => (
            <li
              key={index}
              className={cn(
                'my-3 text-center text-foreground not-last:border-e not-last:border-border-light',
                isTile && 'flex justify-center'
              )}
              style={{ width: `${100 / actions.length}%` }}
            >
              <span
                data-slot-content
                className="relative block min-w-8 cursor-pointer text-sm leading-[1.57] hover:text-primary"
              >
                {action}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export { Card };
