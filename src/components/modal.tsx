import { cn } from 'cn';
import { createPortal } from 'react-dom';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { Button } from './ui/button.tsx';
import { IconLoader2, IconX } from './icons/icons.tsx';
import React, { Activity, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent, ReactElement, ReactNode } from 'react';

/*
 * A dialog with the props of antd's Modal that the application uses (Phase 5, step 8), on Radix's Dialog: modal, with
 * the focus kept inside and the rest of the page hidden from assistive technology while it is open.
 *
 * As antd's, the dialog is rendered only after it was first opened (or at once with `forceRender`) and then stays
 * mounted while it is closed, so that its content keeps its state; `destroyOnClose` unmounts it on closing. While
 * closed, it is hidden by React's `Activity`, which also removes Radix's effects (focus trap, hidden page, scroll
 * lock). The page under it scrolls in antd's way: the mask is the scroll container, the dialog is 100 px from its
 * top (or in its middle with `centered`) and as wide as `width` (520 px), at most the window less 32 px.
 *
 * Escape, the close button and a click on the mask (unless `maskClosable` is false) call `onCancel`; the parent closes
 * the dialog. The default footer has antd's buttons Cancel and OK; antd had no locale set here, so their texts are
 * English (I-025). `className` and `style` go to the dialog box, as antd's; its parts are marked with `data-slot`
 * (`modal-content`, `modal-header`, `modal-body`, `modal-footer`). The application's own prop `flush` leaves out the
 * box's padding (for content that fills the box, such as the diagram editor's frame).
 */

type ButtonProps = { disabled?: boolean; loading?: boolean; className?: string };

export type ModalProps = {
  open?: boolean;
  title?: ReactNode;
  children?: ReactNode;
  // undefined: antd's Cancel and OK buttons; null: no footer
  footer?: ReactNode;
  onOk?: (event: MouseEvent<HTMLButtonElement>) => void;
  onCancel?: (event?: MouseEvent<HTMLElement> | KeyboardEvent) => void;
  okText?: ReactNode;
  cancelText?: ReactNode;
  okButtonProps?: ButtonProps;
  cancelButtonProps?: ButtonProps;
  width?: number | string;
  centered?: boolean;
  closable?: boolean;
  maskClosable?: boolean;
  destroyOnClose?: boolean;
  forceRender?: boolean;
  flush?: boolean;
  className?: string;
  style?: CSSProperties;
  styles?: { body?: CSSProperties };
  // Wraps the dialog box, as antd's (used to stop the propagation of clicks to the page under the dialog)
  modalRender?: (node: ReactNode) => ReactNode;
  afterOpenChange?: (open: boolean) => void;
};

const NO_STYLES = {};

// How long the dialog fades out after closing (antd's is 0.3 s): only then it is hidden. Radix's popups inside it (a
// select's list, a tooltip) have closed by then; hidden earlier, React would stop their effects during their own
// closing animation, and they would stay in the page.
const CLOSING_DURATION = 200;

// The content of a modal dialog: the box with its close button, title, body and footer (also used by the confirmation
// dialogs of `confirm.tsx`).
export function ModalBox({
  title,
  children,
  footer,
  closable,
  onClose,
  bodyStyle,
  bodyClassName,
  isFlush = false
}: {
  title?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  closable: boolean;
  onClose: (event: MouseEvent<HTMLButtonElement>) => void;
  bodyStyle?: CSSProperties;
  bodyClassName?: string;
  isFlush?: boolean;
}) {
  return (
    <div
      data-slot="modal-content"
      className={cn(
        'relative rounded-xl bg-popover text-sm text-popover-foreground shadow-overlay',
        !isFlush && 'px-6 py-5'
      )}
    >
      {!!closable && (
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Close"
          className="absolute top-4 right-4 z-10 text-black/45 hover:text-foreground"
          onClick={onClose}
        >
          <IconX className="text-[22px]" />
        </Button>
      )}
      {!!title && (
        <div data-slot="modal-header" className="mb-2 pe-8">
          <DialogPrimitive.Title
            data-slot="modal-title"
            data-slot-content
            className="text-lg font-medium text-foreground"
          >
            {title}
          </DialogPrimitive.Title>
        </div>
      )}
      <div data-slot="modal-body" data-slot-content className={bodyClassName} style={bodyStyle}>
        {children}
      </div>
      {footer !== null && footer !== undefined && footer !== false && (
        <div data-slot="modal-footer" data-slot-content className="mt-3 flex flex-wrap items-center justify-end gap-2">
          {footer}
        </div>
      )}
    </div>
  );
}

// A footer button with antd's `loading` (disabled, with a spinner before the text)
export function FooterButton({
  variant,
  buttonProps,
  onClick,
  children
}: {
  variant: 'default' | 'outline' | 'destructive-solid';
  buttonProps?: ButtonProps;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
  children: ReactNode;
}) {
  const { loading = false, disabled = false, className } = buttonProps ?? {};
  return (
    <Button variant={variant} className={className} disabled={disabled || loading} onClick={onClick}>
      {loading ? <IconLoader2 spin /> : null}
      {children}
    </Button>
  );
}

function toCssSize(value: number | string) {
  return typeof value === 'number' ? `${value}px` : value;
}

export function Modal({
  open = false,
  title,
  children,
  footer,
  onOk,
  onCancel,
  okText = 'OK',
  cancelText = 'Cancel',
  okButtonProps,
  cancelButtonProps,
  width = 520,
  centered = false,
  closable = true,
  maskClosable = true,
  destroyOnClose = false,
  forceRender = false,
  flush = false,
  className,
  style,
  styles = NO_STYLES,
  modalRender,
  afterOpenChange
}: ModalProps) {
  // The dialog renders into the document's body, so only in the browser (as antd's)
  const [isClient, setIsClient] = useState(false);
  const [wasOpened, setWasOpened] = useState(false);
  const [isShown, setIsShown] = useState(open);
  const previousOpen = useRef(open);

  useEffect(() => {
    setIsClient(true);
  }, []);

  // As antd's, the dialog gives the focus back to the element that had it before the dialog opened (Radix gives it to
  // the dialog's trigger, which there is none of). Noted in a layout effect, before Radix moves the focus.
  const elementFocusedBeforeOpen = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (open) {
      elementFocusedBeforeOpen.current = document.activeElement as HTMLElement | null;
    }
  }, [open]);

  useEffect(() => {
    if (open) {
      setIsShown(true);
      return undefined;
    }
    const timeout = setTimeout(() => setIsShown(false), CLOSING_DURATION);
    return () => clearTimeout(timeout);
  }, [open]);

  useEffect(() => {
    if (open) {
      setWasOpened(true);
    } else if (destroyOnClose) {
      setWasOpened(false);
    }
    if (previousOpen.current !== open) {
      previousOpen.current = open;
      afterOpenChange?.(open);
    }
  }, [open, destroyOnClose, afterOpenChange]);

  const isVisible = open || isShown;
  const isMounted = isVisible || (!destroyOnClose && (wasOpened || forceRender));
  if (!isClient || !isMounted) {
    return null;
  }

  const handleCancel = (event?: MouseEvent<HTMLElement> | KeyboardEvent) => {
    if (open) {
      onCancel?.(event);
    }
  };

  const defaultFooter = (
    <>
      <FooterButton variant="outline" buttonProps={cancelButtonProps} onClick={handleCancel}>
        {cancelText}
      </FooterButton>
      <FooterButton variant="default" buttonProps={okButtonProps} onClick={event => onOk?.(event)}>
        {okText}
      </FooterButton>
    </>
  );

  const box = (
    <ModalBox
      title={title}
      footer={footer === undefined ? defaultFooter : footer}
      closable={closable}
      onClose={handleCancel}
      bodyStyle={styles.body}
      isFlush={flush}
    >
      {children}
    </ModalBox>
  );

  return createPortal(
    <Activity mode={isVisible ? 'visible' : 'hidden'}>
      <DialogPrimitive.Root open>
        <DialogPrimitive.Overlay
          data-slot="modal-wrap"
          className={cn(
            'fixed inset-0 z-1000 flex overflow-auto bg-mask px-4 duration-200',
            open ? 'animate-in fade-in-0' : 'animate-out fade-out-0 [animation-fill-mode:forwards]',
            centered ? 'items-center' : 'items-start'
          )}
        >
          <DialogPrimitive.Content
            data-slot="modal"
            aria-describedby={undefined}
            className={cn(
              'relative mx-auto max-w-full outline-none duration-200',
              open
                ? 'animate-in fade-in-0 zoom-in-95'
                : 'animate-out fade-out-0 zoom-out-95 [animation-fill-mode:forwards]',
              centered ? 'my-6' : 'mt-[100px] mb-6',
              className
            )}
            style={{ width: toCssSize(width), ...style }}
            onEscapeKeyDown={event => {
              event.preventDefault();
              handleCancel(event);
            }}
            onPointerDownOutside={event => {
              event.preventDefault();
              // Only a click on the mask itself closes the dialog, not one on a popup that belongs to it
              if (maskClosable && event.target instanceof HTMLElement && event.target.dataset.slot === 'modal-wrap') {
                handleCancel();
              }
            }}
            onInteractOutside={event => event.preventDefault()}
            onCloseAutoFocus={event => {
              event.preventDefault();
              elementFocusedBeforeOpen.current?.focus();
            }}
          >
            {modalRender ? (modalRender(box) as ReactElement) : box}
          </DialogPrimitive.Content>
        </DialogPrimitive.Overlay>
      </DialogPrimitive.Root>
    </Activity>,
    document.body
  );
}
