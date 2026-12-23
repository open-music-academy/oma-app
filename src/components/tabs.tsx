import { cn } from 'cn';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { IconChevronLeft, IconChevronRight } from './icons/icons.tsx';
import { Tabs as TabsRoot, TabsContent, TabsList, TabsTrigger } from './ui/tabs.tsx';

/*
 * Tabs with the props of antd's Tabs that the application uses (Phase 5, step 11), on shadcn/ui's Tabs (Radix) in the
 * look of antd's "line" tabs (D-060). As in antd, a panel is rendered when its tab is first chosen and then kept
 * (hidden) unless `destroyInactiveTabPane` is set, and the arrow keys move the focus between the tabs without
 * choosing one (Enter or Space chooses it). `renderTabBar={() => null}` hides the tab list. The parts are marked with
 * data-slot (tabs, tabs-list, tabs-trigger, tabs-content-holder, tabs-content) for the application's styles.
 * Unlike antd's, a tab list wider than its box scrolls instead of moving the remaining tabs into a menu: a chevron
 * button at each edge shows that there are hidden tabs in that direction and scrolls the list by most of its width
 * (step 15, D-071), and the selected tab is scrolled into view. The buttons are for the pointer only; the keyboard
 * reaches every tab with the arrow keys, and the browser scrolls the focused tab into view. The application's own
 * prop `fill` makes the tabs as high as their box and the panels as high as the rest (the resource selector).
 */

// The width of a scroll button; a tab scrolled into view keeps this distance from the edge
const SCROLL_BUTTON_WIDTH = 32;

export type TabsItem = {
  key: string;
  label?: ReactNode;
  icon?: ReactNode;
  children?: ReactNode;
  disabled?: boolean;
  forceRender?: boolean;
  className?: string;
};

type TabsProps = {
  items?: TabsItem[];
  activeKey?: string | null;
  defaultActiveKey?: string;
  onChange?: (key: string) => void;
  type?: 'line';
  size?: 'small' | 'middle';
  destroyInactiveTabPane?: boolean;
  fill?: boolean;
  renderTabBar?: () => ReactNode;
  className?: string;
  style?: CSSProperties;
};

const NO_ITEMS: TabsItem[] = [];

type ScrollState = { canScrollStart: boolean; canScrollEnd: boolean };

const NO_SCROLL: ScrollState = { canScrollStart: false, canScrollEnd: false };

function getScrollState(list: HTMLElement): ScrollState {
  const maxScrollLeft = list.scrollWidth - list.clientWidth;
  // Rounding with zoom or fractional widths can leave a pixel or less
  return { canScrollStart: list.scrollLeft > 1, canScrollEnd: list.scrollLeft < maxScrollLeft - 1 };
}

function TabsScrollButton({ direction, onClick }: { direction: 'start' | 'end'; onClick: () => void }) {
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden
      data-slot="tabs-scroll-button"
      data-direction={direction}
      onClick={onClick}
      style={{ width: SCROLL_BUTTON_WIDTH }}
      className={cn(
        'absolute top-0 bottom-px z-1 flex cursor-pointer items-center text-foreground hover:text-primary-hover',
        direction === 'start'
          ? 'left-0 justify-start bg-linear-to-r from-background from-60% to-transparent'
          : 'right-0 justify-end bg-linear-to-l from-background from-60% to-transparent'
      )}
    >
      {direction === 'start' ? <IconChevronLeft /> : <IconChevronRight />}
    </button>
  );
}

function Tabs({
  items = NO_ITEMS,
  activeKey,
  defaultActiveKey,
  onChange,
  size = 'middle',
  destroyInactiveTabPane = false,
  fill = false,
  renderTabBar,
  className,
  style
}: TabsProps) {
  const [uncontrolledKey, setUncontrolledKey] = useState(() => defaultActiveKey ?? items[0]?.key);
  const selectedKey = activeKey === undefined || activeKey === null ? uncontrolledKey : activeKey;
  const [visitedKeys, setVisitedKeys] = useState<string[]>(() => (selectedKey ? [selectedKey] : []));

  if (selectedKey && !visitedKeys.includes(selectedKey)) {
    setVisitedKeys([...visitedKeys, selectedKey]);
  }

  const handleValueChange = (key: string) => {
    if (activeKey === undefined || activeKey === null) {
      setUncontrolledKey(key);
    }
    onChange?.(key);
  };

  const isTabBarHidden = renderTabBar && renderTabBar() === null;

  const listRef = useRef<HTMLDivElement>(null);
  const [scrollState, setScrollState] = useState<ScrollState>(NO_SCROLL);

  const updateScrollState = useCallback(() => {
    const list = listRef.current;
    if (!list) {
      return;
    }
    const next = getScrollState(list);
    setScrollState(previous =>
      previous.canScrollStart === next.canScrollStart && previous.canScrollEnd === next.canScrollEnd ? previous : next
    );
  }, []);

  useEffect(() => {
    const list = listRef.current;
    if (!list) {
      return undefined;
    }
    updateScrollState();
    const observer = new ResizeObserver(updateScrollState);
    observer.observe(list);
    for (const trigger of list.children) {
      observer.observe(trigger);
    }
    return () => observer.disconnect();
  }, [items, isTabBarHidden, updateScrollState]);

  // Scrolls the list itself, not the page (scrollIntoView would also scroll the page to the tabs)
  useEffect(() => {
    const list = listRef.current;
    const trigger = list?.querySelector<HTMLElement>('[data-slot="tabs-trigger"][data-state="active"]');
    if (!list || !trigger) {
      return;
    }
    const start = trigger.offsetLeft - list.offsetLeft;
    const end = start + trigger.offsetWidth;
    if (start < list.scrollLeft + SCROLL_BUTTON_WIDTH) {
      list.scrollLeft = start - SCROLL_BUTTON_WIDTH;
    } else if (end > list.scrollLeft + list.clientWidth - SCROLL_BUTTON_WIDTH) {
      list.scrollLeft = end - list.clientWidth + SCROLL_BUTTON_WIDTH;
    }
  }, [selectedKey, items, isTabBarHidden]);

  const scrollBy = (direction: 'start' | 'end') => {
    const list = listRef.current;
    if (!list) {
      return;
    }
    const distance = Math.max(list.clientWidth - 2 * SCROLL_BUTTON_WIDTH, SCROLL_BUTTON_WIDTH);
    list.scrollBy({ left: direction === 'start' ? -distance : distance, behavior: 'smooth' });
  };

  return (
    <TabsRoot
      value={selectedKey}
      onValueChange={handleValueChange}
      activationMode="manual"
      className={cn('gap-0 text-sm text-foreground', fill && 'h-full', className)}
      style={style}
    >
      {!isTabBarHidden && (
        <div data-slot="tabs-list-holder" className="relative mb-4 shrink-0">
          <TabsList
            ref={listRef}
            onScroll={updateScrollState}
            className="overflow-x-auto overflow-y-hidden [scrollbar-width:none]"
          >
            {items.map(item => (
              <TabsTrigger
                key={item.key}
                value={item.key}
                disabled={item.disabled}
                data-slot-content
                className={cn(
                  'data-active:[text-shadow:0_0_0.25px_currentcolor]',
                  size === 'small' && 'group-data-[variant=line]/tabs-list:py-2'
                )}
              >
                {item.icon ? (
                  <>
                    <span className="me-1.5 inline-flex">{item.icon}</span>
                    <span>{item.label}</span>
                  </>
                ) : (
                  item.label
                )}
              </TabsTrigger>
            ))}
          </TabsList>
          {scrollState.canScrollStart && <TabsScrollButton direction="start" onClick={() => scrollBy('start')} />}
          {scrollState.canScrollEnd && <TabsScrollButton direction="end" onClick={() => scrollBy('end')} />}
        </div>
      )}
      <div data-slot="tabs-content-holder" className={cn('min-h-0 w-full flex-auto', fill && 'h-full')}>
        {items.map(item => {
          const isSelected = item.key === selectedKey;
          const isKept = !destroyInactiveTabPane && (visitedKeys.includes(item.key) || item.forceRender);
          if (!isSelected && !isKept) {
            return null;
          }
          return (
            <TabsContent
              key={item.key}
              value={item.key}
              forceMount
              hidden={!isSelected}
              data-slot-content
              className={cn(
                'outline-none focus-visible:outline-2 focus-visible:outline-primary-border',
                item.className
              )}
            >
              {item.children}
            </TabsContent>
          );
        })}
      </div>
    </TabsRoot>
  );
}

export { Tabs };
