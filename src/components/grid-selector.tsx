import type { KeyboardEvent, ReactNode } from 'react';
import React, { useEffect, useRef } from 'react';
import classNames from 'classnames';
import { noop } from '../utils/noop.ts';

type GridSelectorItem = { key: string; icon?: ReactNode; label?: ReactNode };

const DEFAULT_GRID_SELECTOR_ITEMS: GridSelectorItem[] = [];

type GridSelectorProps = {
  items?: GridSelectorItem[];
  onSelectionChange?: (itemKey: string, isConfirmed: boolean) => void;
  selectedItemKey?: string | null;
};

function GridSelector({
  items = DEFAULT_GRID_SELECTOR_ITEMS,
  selectedItemKey = null,
  onSelectionChange = noop
}: GridSelectorProps) {
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!selectedItemKey) {
      return;
    }

    const selectedElement = listRef.current?.querySelector<HTMLElement>(
      `[data-item-key="${selectedItemKey.replaceAll('"', '\\"')}"]`
    );
    if (selectedElement && selectedElement !== document.activeElement) {
      selectedElement.focus();
    }
  }, [selectedItemKey]);

  const handleKeyUp = (event: KeyboardEvent) => {
    if (event.key === 'Enter' && selectedItemKey) {
      onSelectionChange(selectedItemKey, true);
    }
  };

  const handleItemFocus = (itemKey: string) => {
    if (itemKey !== selectedItemKey) {
      onSelectionChange(itemKey, false);
    }
  };

  const handleItemDoubleClick = (itemKey: string) => {
    onSelectionChange(itemKey, true);
  };

  return (
    <ul
      ref={listRef}
      className="GridSelector m-0 grid grid-cols-[repeat(auto-fill,minmax(min(96px,100%),1fr))] gap-control p-0"
      onKeyUp={handleKeyUp}
    >
      {items.map((item, index) => (
        <li
          key={item.key}
          tabIndex={index + 1}
          data-item-key={item.key}
          onFocus={() => handleItemFocus(item.key)}
          className={classNames(
            'm-0 flex h-auto w-full cursor-pointer select-none flex-col items-center rounded-md border border-transparent p-control hovered:[box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-border)]',
            item.key === selectedItemKey && 'bg-background-base [outline:none]'
          )}
          onDoubleClick={() => handleItemDoubleClick(item.key)}
        >
          <div className="p-0.5 text-[32px]">{item.icon}</div>
          <div className="h-10 text-center leading-[130%]">{item.label}</div>
        </li>
      ))}
    </ul>
  );
}

export default GridSelector;
