import { cn } from 'cn';
import React from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from './icons/icons.tsx';

/*
 * Page links with the props of antd's Pagination that the application uses (Phase 5, step 11), in antd's look and
 * with its choice of pages: all pages up to 7, otherwise the first and the last page, two pages on each side of the
 * current one and "•••" to jump 5 pages. Texts as antd's without a locale (English, I-025). As in antd, the page
 * numbers and the jumps are tab stops chosen with Enter (B-017).
 */

type PaginationProps = {
  current?: number;
  pageSize?: number;
  total?: number;
  hideOnSinglePage?: boolean;
  onChange?: (page: number, pageSize: number) => void;
  className?: string;
};

const BUFFER = 2;

function getPages(current: number, pageCount: number): (number | 'jump-prev' | 'jump-next')[] {
  if (pageCount <= 3 + BUFFER * 2) {
    return Array.from({ length: pageCount }, (_, i) => i + 1);
  }
  let left = Math.max(1, current - BUFFER);
  let right = Math.min(current + BUFFER, pageCount);
  if (current - 1 <= BUFFER) {
    right = 1 + BUFFER * 2;
  }
  if (pageCount - current <= BUFFER) {
    left = pageCount - BUFFER * 2;
  }
  const pages: (number | 'jump-prev' | 'jump-next')[] = [];
  for (let page = left; page <= right; page += 1) {
    pages.push(page);
  }
  if (left - 1 >= BUFFER * 2 && current !== 1 + 2) {
    pages.unshift('jump-prev');
  } else if (left - 1 >= 2) {
    pages.unshift(left - 1);
  }
  if (pageCount - right >= BUFFER * 2 && current !== pageCount - 2) {
    pages.push('jump-next');
  } else if (pageCount - right >= 2) {
    pages.push(right + 1);
  }
  if (left !== 1) {
    pages.unshift(1);
  }
  if (right !== pageCount) {
    pages.push(pageCount);
  }
  return pages;
}

const ITEM =
  'inline-block h-8 min-w-8 me-2 cursor-pointer rounded-lg text-center align-middle leading-[30px] select-none';

// The page numbers and the jumps, which antd made focusable list items
const FOCUSABLE_ITEM =
  'outline-none focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-primary-border';

function Pagination({
  current = 1,
  pageSize = 10,
  total = 0,
  hideOnSinglePage = false,
  onChange,
  className
}: PaginationProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  if (hideOnSinglePage && pageCount <= 1) {
    return null;
  }

  const goTo = (page: number) => {
    const target = Math.min(Math.max(page, 1), pageCount);
    if (target !== current) {
      onChange?.(target, pageSize);
    }
  };

  const handleItemKeyDown = (event: KeyboardEvent<HTMLLIElement>, page: number) => {
    if (event.key === 'Enter') {
      goTo(page);
    }
  };

  const arrow = (title: string, page: number, isDisabled: boolean, icon: ReactNode) => (
    <li title={title} className={cn(ITEM, 'leading-8', isDisabled && 'cursor-not-allowed')}>
      <button
        type="button"
        disabled={isDisabled}
        aria-label={title}
        className={cn(
          'block size-full rounded-lg border border-transparent bg-transparent p-0 text-center text-[13.5px] text-foreground transition-all',
          isDisabled ? 'cursor-not-allowed text-disabled' : 'cursor-pointer hover:bg-black/6 active:bg-black/15'
        )}
        onClick={() => goTo(page)}
      >
        <span className="inline-flex">{icon}</span>
      </button>
    </li>
  );

  return (
    <ul data-slot="pagination" className={cn('m-0 flex list-none flex-wrap p-0 text-sm text-foreground', className)}>
      {arrow('Previous Page', current - 1, current <= 1, <ChevronLeftIcon aria-label="left" />)}
      {getPages(current, pageCount).map(page =>
        typeof page === 'number' ? (
          <li
            key={page}
            title={String(page)}
            tabIndex={0}
            className={cn(
              ITEM,
              FOCUSABLE_ITEM,
              'border border-transparent bg-white transition-all',
              page === current
                ? 'border-primary font-medium text-primary hover:border-primary-hover hover:text-primary-hover'
                : 'hover:bg-black/6 active:bg-black/15'
            )}
            onClick={() => goTo(page)}
            onKeyDown={event => handleItemKeyDown(event, page)}
          >
            <a className="block px-1.5 text-inherit no-underline">{page}</a>
          </li>
        ) : (
          <li
            key={page}
            title={page === 'jump-prev' ? 'Previous 5 Pages' : 'Next 5 Pages'}
            tabIndex={0}
            className={cn(ITEM, FOCUSABLE_ITEM, 'group/jump leading-8')}
            onClick={() => goTo(page === 'jump-prev' ? current - 5 : current + 5)}
            onKeyDown={event => handleItemKeyDown(event, page === 'jump-prev' ? current - 5 : current + 5)}
          >
            <span className="relative block">
              <span className="absolute inset-0 m-auto text-[13.5px] text-primary opacity-0 transition-all group-hover/jump:opacity-100 group-focus-visible/jump:opacity-100">
                {page === 'jump-prev' ? '«' : '»'}
              </span>
              <span className="block tracking-[2px] text-disabled transition-all group-hover/jump:opacity-0 group-focus-visible/jump:opacity-0">
                •••
              </span>
            </span>
          </li>
        )
      )}
      {arrow('Next Page', current + 1, current >= pageCount, <ChevronRightIcon aria-label="right" />)}
    </ul>
  );
}

export { Pagination };
