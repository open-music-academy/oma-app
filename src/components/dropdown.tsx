import React, { useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { noop } from '../utils/noop.ts';
import { toSideAndAlign } from './placement.ts';
import type { Placement } from './placement.ts';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from './ui/dropdown-menu.tsx';

export type DropdownItem =
  | { type: 'divider'; key?: string }
  | {
      type?: undefined;
      key: string;
      label: ReactNode;
      icon?: ReactNode;
      disabled?: boolean;
      danger?: boolean;
      // Called when this item is chosen, before the dropdown's onSelect
      onClick?: () => void;
      // A submenu
      children?: DropdownItem[];
    };

type DropdownProps = {
  items: DropdownItem[];
  // Called with the key of the chosen item (also of an item in a submenu)
  onSelect?: (key: string) => void;
  placement?: Placement;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  // Where the menu is rendered, for example inside an element shown in fullscreen; called when the menu opens;
  // default: the document's body
  getContainer?: () => HTMLElement | null;
  // One element that renders a DOM element and passes on its ref and event handlers
  children: ReactElement;
};

function renderIcon(icon: ReactNode) {
  // antd's menu icons: the small font size, at least as wide as the text's font size
  return icon ? <span className="inline-flex min-w-(--text-sm) text-xs">{icon}</span> : null;
}

function renderItems(items: DropdownItem[], onSelect: (key: string) => void): ReactNode[] {
  return items.map((item, index) => {
    if (item.type === 'divider') {
      return <DropdownMenuSeparator key={item.key ?? `divider-${index}`} />;
    }
    if (item.children) {
      return (
        <DropdownMenuSub key={item.key}>
          <DropdownMenuSubTrigger disabled={item.disabled} className="gap-2">
            {renderIcon(item.icon)}
            {item.label}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>{renderItems(item.children, onSelect)}</DropdownMenuSubContent>
        </DropdownMenuSub>
      );
    }
    const { key, onClick } = item;
    return (
      <DropdownMenuItem
        key={key}
        disabled={item.disabled}
        variant={item.danger ? 'destructive' : 'default'}
        className="gap-2"
        onSelect={() => {
          onClick?.();
          onSelect(key);
        }}
      >
        {renderIcon(item.icon)}
        {item.label}
      </DropdownMenuItem>
    );
  });
}

/*
 * A menu that opens from an element: shadcn/ui's DropdownMenu (Radix) built from a list of items, with icons,
 * dividers, disabled and dangerous items and submenus (Phase 5, step 6). Other props (and the ref) go to the
 * trigger, so that the trigger can also have a tooltip.
 */
export function Dropdown({
  items,
  onSelect = noop,
  placement = 'bottomLeft',
  open,
  onOpenChange,
  disabled = false,
  getContainer,
  children,
  ...triggerProps
}: DropdownProps) {
  const [side, align] = toSideAndAlign(placement);
  const [isOpenUncontrolled, setIsOpenUncontrolled] = useState(false);
  const isOpen = open ?? isOpenUncontrolled;

  const handleOpenChange = (newOpen: boolean) => {
    setIsOpenUncontrolled(newOpen);
    onOpenChange?.(newOpen);
  };

  return (
    <DropdownMenu open={isOpen} onOpenChange={handleOpenChange} modal={false}>
      <DropdownMenuTrigger asChild disabled={disabled} {...triggerProps}>
        {children}
      </DropdownMenuTrigger>
      <DropdownMenuContent side={side} align={align} container={isOpen ? getContainer?.() : undefined}>
        {renderItems(items, onSelect)}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
