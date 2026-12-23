import { cn } from 'cn';
import React from 'react';
import type { ReactNode } from 'react';

/*
 * A breadcrumb trail with the props of antd's Breadcrumb that the application uses (Phase 5, step 11): items with a
 * title and an optional link, separated by "/", the last one in the text color, as in antd. The links look like the
 * other links on a page (underlined, without the underline on hover), not like antd's with a background on hover,
 * which the application's pages removed anyway (Phase 5a fixes); they keep antd's height of 24 px. The links are
 * marked with data-slot="breadcrumb-link" for the application's styles.
 */

export type BreadcrumbItem = { title?: ReactNode; href?: string };

type BreadcrumbProps = { items?: BreadcrumbItem[]; className?: string };

const NO_ITEMS: BreadcrumbItem[] = [];

function Breadcrumb({ items = NO_ITEMS, className }: BreadcrumbProps) {
  return (
    <nav data-slot="breadcrumb" className={cn('text-sm text-foreground', className)}>
      <ol className="m-0 flex list-none flex-wrap p-0">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <React.Fragment key={index}>
              <li data-slot-content className={cn(isLast && 'text-foreground')}>
                {item.href ? (
                  <a
                    data-slot="breadcrumb-link"
                    href={item.href}
                    className="inline-block h-6 text-inherit underline hover:no-underline active:no-underline"
                  >
                    {item.title}
                  </a>
                ) : (
                  <span data-slot="breadcrumb-link">{item.title}</span>
                )}
              </li>
              {!isLast && (
                <li data-slot="breadcrumb-separator" aria-hidden="true" className="mx-2">
                  /
                </li>
              )}
            </React.Fragment>
          );
        })}
      </ol>
    </nav>
  );
}

export { Breadcrumb };
