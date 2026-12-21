import React, { useEffect, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { toSideAndAlign } from './placement.ts';
import type { Placement } from './placement.ts';
import { PopoverContent, PopoverHeader, Popover as PopoverRoot, PopoverTitle, PopoverTrigger } from './ui/popover.tsx';

const HOVER_DELAY_IN_MS = 100;

type PopoverProps = {
  content: ReactNode;
  title?: ReactNode;
  // How it opens: when the pointer is over the trigger (and stays open while it is over the content), or on click
  trigger?: 'hover' | 'click';
  placement?: Placement;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  // Classes for the floating panel, for example to let it grow wider than its default maximum
  contentClassName?: string;
  // One element that renders a DOM element and passes on its ref and event handlers
  children: ReactElement;
};

/*
 * Content in a floating panel next to an element: shadcn/ui's Popover (Radix) with an optional title (Phase 5,
 * step 6). It opens on click or, as antd's default, on hover, after antd's delay of 0.1 s. Other props (and the ref)
 * go to the trigger.
 */
export function Popover({
  content,
  title,
  trigger = 'hover',
  placement = 'top',
  open,
  onOpenChange,
  disabled = false,
  contentClassName,
  children,
  ...triggerProps
}: PopoverProps) {
  const [side, align] = toSideAndAlign(placement);
  const [isOpenUncontrolled, setIsOpenUncontrolled] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const isOpen = !disabled && (open ?? isOpenUncontrolled);

  useEffect(() => () => clearTimeout(timeoutRef.current), []);

  const setOpen = (newOpen: boolean) => {
    if (disabled && newOpen) {
      return;
    }
    setIsOpenUncontrolled(newOpen);
    onOpenChange?.(newOpen);
  };

  const setOpenAfterDelay = (newOpen: boolean) => {
    clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setOpen(newOpen), HOVER_DELAY_IN_MS);
  };

  const hoverProps =
    trigger === 'hover'
      ? { onPointerEnter: () => setOpenAfterDelay(true), onPointerLeave: () => setOpenAfterDelay(false) }
      : {};

  return (
    <PopoverRoot open={isOpen} onOpenChange={setOpen}>
      <PopoverTrigger asChild {...triggerProps} {...hoverProps}>
        {children}
      </PopoverTrigger>
      <PopoverContent side={side} align={align} className={contentClassName} data-slot-content {...hoverProps}>
        {!!title && (
          <PopoverHeader>
            <PopoverTitle data-slot-content>{title}</PopoverTitle>
          </PopoverHeader>
        )}
        {content}
      </PopoverContent>
    </PopoverRoot>
  );
}
