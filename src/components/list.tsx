import { cn } from 'cn';
import React from 'react';
import type { ReactNode } from 'react';

/*
 * A plain list with the props of antd's List that the application uses (Phase 5, step 11): items from `dataSource`,
 * rendered by `renderItem` as List.Item, an optional header, lines between the items, as in antd.
 */

type ListProps<T> = {
  dataSource?: T[];
  renderItem: (item: T, index: number) => ReactNode;
  header?: ReactNode;
  size?: 'default' | 'small';
  className?: string;
};

function List<T>({ dataSource, renderItem, header, size = 'default', className }: ListProps<T>) {
  const isSmall = size === 'small';
  return (
    <div data-slot="list" data-size={size} className={cn('group/list relative text-sm text-foreground', className)}>
      {!!header && (
        <div
          data-slot="list-header"
          data-slot-content
          className={cn('border-b border-[rgba(25,25,25,0.1)]', isSmall ? 'px-4 py-2' : 'py-3')}
        >
          {header}
        </div>
      )}
      <ul className="m-0 list-none p-0">{(dataSource ?? []).map((item, index) => renderItem(item, index))}</ul>
    </div>
  );
}

function ListItem({ children }: { children?: ReactNode }) {
  return (
    <li
      data-slot="list-item"
      data-slot-content
      className="flex items-center justify-between border-b border-[rgba(25,25,25,0.1)] py-3 text-foreground last:border-b-0 group-data-[size=small]/list:px-4 group-data-[size=small]/list:py-2"
    >
      {children}
    </li>
  );
}

List.Item = ListItem;

export { List };
