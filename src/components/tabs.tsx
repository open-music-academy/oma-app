import { cn } from 'cn';
import React, { useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { Tabs as TabsRoot, TabsContent, TabsList, TabsTrigger } from './ui/tabs.tsx';

/*
 * Tabs with the props of antd's Tabs that the application uses (Phase 5, step 11), on shadcn/ui's Tabs (Radix) in the
 * look of antd's "line" tabs (D-060). As in antd, a panel is rendered when its tab is first chosen and then kept
 * (hidden) unless `destroyInactiveTabPane` is set, and the arrow keys move the focus between the tabs without
 * choosing one (Enter or Space chooses it). `renderTabBar={() => null}` hides the tab list. The parts are marked with
 * data-slot (tabs, tabs-list, tabs-trigger, tabs-content-holder, tabs-content) for the application's styles.
 * Unlike antd's, a tab list wider than its box scrolls instead of moving the remaining tabs into a menu.
 */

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
  renderTabBar?: () => ReactNode;
  className?: string;
  style?: CSSProperties;
};

const NO_ITEMS: TabsItem[] = [];

function Tabs({
  items = NO_ITEMS,
  activeKey,
  defaultActiveKey,
  onChange,
  size = 'middle',
  destroyInactiveTabPane = false,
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

  return (
    <TabsRoot
      value={selectedKey}
      onValueChange={handleValueChange}
      activationMode="manual"
      className={cn('gap-0 text-sm text-foreground', className)}
      style={style}
    >
      {!isTabBarHidden && (
        <TabsList className="mb-4 shrink-0 overflow-x-auto overflow-y-hidden [scrollbar-width:none]">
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
      )}
      <div data-slot="tabs-content-holder" className="min-h-0 w-full flex-auto">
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
