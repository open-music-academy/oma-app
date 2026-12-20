import { cn } from 'cn';
import React from 'react';
import type { ReactNode } from 'react';
import { Dialog as DialogPrimitive } from 'radix-ui';

/*
 * A panel that slides in from the side, with the props of antd's Drawer that the application uses (Phase 5, step
 * 11), on Radix's Dialog (shadcn/ui's Sheet pattern): antd's width (378 px), title row, padding, mask and motion; a
 * click on the mask or Escape calls onClose.
 */

type DrawerProps = {
  open?: boolean;
  title?: ReactNode;
  placement?: 'right' | 'left';
  closable?: boolean;
  onClose?: () => void;
  children?: ReactNode;
};

function Drawer({ open = false, title, placement = 'right', onClose, children }: DrawerProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={isOpen => !isOpen && onClose?.()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          data-slot="drawer-mask"
          className="fixed inset-0 z-1000 bg-mask duration-300 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0"
        />
        <DialogPrimitive.Content
          data-slot="drawer"
          aria-describedby={undefined}
          className={cn(
            'fixed inset-y-0 z-1000 flex w-[378px] max-w-full flex-col bg-white text-sm text-foreground shadow-overlay outline-none duration-300 data-open:animate-in data-closed:animate-out',
            placement === 'right'
              ? 'end-0 data-open:slide-in-from-right data-closed:slide-out-to-right'
              : 'start-0 data-open:slide-in-from-left data-closed:slide-out-to-left'
          )}
        >
          <div data-slot="drawer-header" className="flex items-center border-b border-[rgba(25,25,25,0.1)] px-6 py-4">
            <DialogPrimitive.Title
              data-slot="drawer-title"
              data-slot-content
              className="flex-1 text-[17.5px] leading-[1.444] font-medium text-foreground"
            >
              {title}
            </DialogPrimitive.Title>
          </div>
          <div data-slot="drawer-body" data-slot-content className="min-h-0 flex-1 overflow-auto p-6">
            {children}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export { Drawer };
