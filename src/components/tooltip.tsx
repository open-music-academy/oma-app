import React, { cloneElement, isValidElement } from 'react';
import { Slot } from 'radix-ui';
import type { CSSProperties, FocusEvent, ReactElement, ReactNode } from 'react';
import { toSideAndAlign } from './placement.ts';
import type { Placement } from './placement.ts';
import { Tooltip as TooltipRoot, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip.tsx';

type ChildProps = { disabled?: boolean; style?: CSSProperties };

type TooltipProps = {
  // The text shown on hover and focus; nothing is shown when it is empty
  title?: ReactNode;
  placement?: Placement;
  // One element that renders a DOM element and passes on its ref and event handlers (an element, a Button, an icon)
  children: ReactElement<ChildProps>;
  onFocus?: (event: FocusEvent<HTMLElement>) => void;
};

function preventOpeningOnInvisibleFocus(event: FocusEvent<HTMLElement>) {
  if (!(event.target as HTMLElement).matches(':focus-visible')) {
    event.preventDefault();
  }
}

/*
 * A tooltip on an element: shadcn/ui's Tooltip (Radix) with the trigger, the content and the placement in one
 * component (Phase 5, step 6). A disabled element receives no pointer events, so it is wrapped in a span that
 * shows the tooltip, as antd did it. Each tooltip has its own provider, so it also works in content rendered outside
 * the application's root (antd's static dialogs); it opens after antd's delay of 0.1 s. Other props (and the ref)
 * go to the trigger, so that the tooltip can itself be the trigger of a menu or popover.
 * Radix opens a tooltip when its trigger gets the focus. A dialog or menu gives the focus back to the element that
 * opened it when it closes, so the tooltip of that element opened and stayed until something else took the focus
 * (antd's opened on hover only). It opens on focus only when the focus is visible (`:focus-visible`, as with the
 * keyboard) now; Radix leaves out its own handler when ours prevents the default (step 15, D-071).
 */
export function Tooltip({ title, placement = 'top', children, onFocus, ...triggerProps }: TooltipProps) {
  if (title === undefined || title === null || title === '' || title === false) {
    return (
      <Slot.Root onFocus={onFocus} {...triggerProps}>
        {children}
      </Slot.Root>
    );
  }

  const handleFocus = (event: FocusEvent<HTMLElement>) => {
    onFocus?.(event);
    preventOpeningOnInvisibleFocus(event);
  };

  const [side, align] = toSideAndAlign(placement);
  const trigger =
    isValidElement(children) && children.props.disabled ? (
      <span className="inline-block cursor-not-allowed">
        {cloneElement(children, { style: { ...children.props.style, pointerEvents: 'none' } })}
      </span>
    ) : (
      children
    );

  return (
    <TooltipProvider delayDuration={100}>
      <TooltipRoot>
        <TooltipTrigger asChild onFocus={handleFocus} {...triggerProps}>
          {trigger}
        </TooltipTrigger>
        <TooltipContent side={side} align={align}>
          {title}
        </TooltipContent>
      </TooltipRoot>
    </TooltipProvider>
  );
}
