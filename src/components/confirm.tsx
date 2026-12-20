import { cn } from 'cn';
import { createRoot } from 'react-dom/client';
import { AlertDialog as AlertDialogPrimitive } from 'radix-ui';
import { FooterButton } from './modal.tsx';
import { AlertCircleFilledIcon, InfoCircleFilledIcon } from './icons/icons.tsx';
import React, { useMemo, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';

/*
 * Confirmation dialogs with the API of antd's `Modal.confirm`, `Modal.info` and `Modal.useModal` that the application
 * uses (Phase 5, step 8), on Radix's AlertDialog (role `alertdialog`).
 *
 * `confirm(config)` and `info(config)` open a dialog in its own React root, without the application's contexts (as
 * antd's static methods); `useModal()` returns the same functions and an element to render, so that the dialogs get
 * the contexts of the component that renders it. Both return `{ update, destroy }`: `update` merges a new config into
 * the current one, `destroy` closes the dialog.
 *
 * As in antd, the OK button calls `onOk` and closes the dialog if it returns nothing; while a returned promise is
 * pending, the button shows that it is loading, and the dialog closes when the promise resolves (and stays open when it
 * is rejected); any other return value keeps the dialog open (the caller closes it with `destroy`). The same holds for
 * the Cancel button and `onCancel`; Escape calls `onCancel` and closes the dialog.
 */

export type ConfirmConfig = {
  title?: ReactNode;
  content?: ReactNode;
  okText?: ReactNode;
  cancelText?: ReactNode;
  okType?: 'primary' | 'danger';
  okButtonProps?: { disabled?: boolean; loading?: boolean };
  onOk?: () => unknown;
  onCancel?: () => unknown;
  width?: number | string;
};

export type ConfirmHandle = {
  update: (config: ConfirmConfig) => void;
  destroy: () => void;
};

type DialogType = 'confirm' | 'info';

function isThenable(value: unknown): value is PromiseLike<unknown> {
  return typeof (value as PromiseLike<unknown> | null)?.then === 'function';
}

function ConfirmDialog({
  type,
  config,
  open,
  onClose,
  afterClose
}: {
  type: DialogType;
  config: ConfirmConfig;
  open: boolean;
  onClose: () => void;
  afterClose: () => void;
}) {
  const {
    title,
    content,
    okText = 'OK',
    cancelText = 'Cancel',
    okType = 'primary',
    okButtonProps,
    onOk,
    onCancel,
    width = 416
  } = config;
  // As antd's, the dialog gives the focus back to the element that had it before (Radix gives it to a trigger)
  const [elementFocusedBefore] = useState(() => document.activeElement as HTMLElement | null);
  const [pendingAction, setPendingAction] = useState<'ok' | 'cancel' | null>(null);

  const runAction = (action: 'ok' | 'cancel', callback?: () => unknown) => {
    if (pendingAction) {
      return;
    }
    const result = callback?.();
    if (isThenable(result)) {
      setPendingAction(action);
      result.then(
        () => {
          setPendingAction(null);
          onClose();
        },
        () => setPendingAction(null)
      );
    } else if (!result) {
      onClose();
    }
  };

  const Icon = type === 'info' ? InfoCircleFilledIcon : AlertCircleFilledIcon;

  return (
    <AlertDialogPrimitive.Root open={open}>
      <AlertDialogPrimitive.Portal>
        <AlertDialogPrimitive.Overlay
          data-slot="modal-wrap"
          className="fixed inset-0 z-1000 flex items-start overflow-auto bg-mask px-4 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0"
        >
          <AlertDialogPrimitive.Content
            data-slot="modal"
            aria-describedby={undefined}
            className="relative mx-auto mt-[100px] mb-6 max-w-full outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95"
            style={{ width: typeof width === 'number' ? `${width}px` : width }}
            onEscapeKeyDown={event => {
              event.preventDefault();
              onCancel?.();
              onClose();
            }}
            onCloseAutoFocus={event => {
              event.preventDefault();
              elementFocusedBefore?.focus();
              setTimeout(afterClose, 0);
            }}
          >
            <div
              data-slot="modal-content"
              className="rounded-xl bg-popover px-6 py-5 text-sm text-popover-foreground shadow-overlay"
            >
              <div className="flex gap-3">
                {/* The color sits on a wrapper: antd's unlayered .anticon rule sets color: inherit on the icon */}
                <span
                  className={cn(
                    'mt-[3px] shrink-0 self-start text-[22px] leading-none',
                    type === 'info' ? 'text-primary' : 'text-warning'
                  )}
                >
                  <Icon />
                </span>
                <div className="min-w-0 flex-1">
                  <AlertDialogPrimitive.Title
                    data-slot="modal-title"
                    data-slot-content
                    className="text-lg font-medium text-foreground"
                  >
                    {title}
                  </AlertDialogPrimitive.Title>
                  <div data-slot="modal-body" data-slot-content className="mt-2">
                    {content}
                  </div>
                </div>
              </div>
              <div
                data-slot="modal-footer"
                data-slot-content
                className="mt-6 flex flex-wrap items-center justify-end gap-2"
              >
                {type === 'confirm' && (
                  <FooterButton
                    variant="outline"
                    buttonProps={{ loading: pendingAction === 'cancel' }}
                    onClick={() => runAction('cancel', onCancel)}
                  >
                    {cancelText}
                  </FooterButton>
                )}
                <FooterButton
                  variant={okType === 'danger' ? 'destructive-solid' : 'default'}
                  buttonProps={{ ...okButtonProps, loading: okButtonProps?.loading || pendingAction === 'ok' }}
                  onClick={() => runAction('ok', onOk)}
                >
                  {okText}
                </FooterButton>
              </div>
            </div>
          </AlertDialogPrimitive.Content>
        </AlertDialogPrimitive.Overlay>
      </AlertDialogPrimitive.Portal>
    </AlertDialogPrimitive.Root>
  );
}

// A dialog in its own React root, without the application's contexts (antd's static Modal.confirm)
function openInOwnRoot(type: DialogType, initialConfig: ConfirmConfig): ConfirmHandle {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  let config = initialConfig;
  let open = true;
  let isRemoved = false;

  const remove = () => {
    if (!isRemoved) {
      isRemoved = true;
      root.unmount();
      container.remove();
    }
  };

  const render = () => {
    if (!isRemoved) {
      root.render(<ConfirmDialog type={type} config={config} open={open} onClose={close} afterClose={remove} />);
    }
  };

  function close() {
    open = false;
    render();
  }

  render();

  return {
    update: newConfig => {
      config = { ...config, ...newConfig };
      render();
    },
    destroy: close
  };
}

export function confirm(config: ConfirmConfig) {
  return openInOwnRoot('confirm', config);
}

export function info(config: ConfirmConfig) {
  return openInOwnRoot('info', config);
}

type Entry = { id: number; type: DialogType; config: ConfirmConfig; open: boolean };

export type ModalApi = {
  confirm: (config: ConfirmConfig) => ConfirmHandle;
  info: (config: ConfirmConfig) => ConfirmHandle;
};

// The dialogs as part of the calling component's tree, so that their content gets its contexts (antd's useModal)
export function useModal(): [ModalApi, ReactElement] {
  const [entries, setEntries] = useState<Entry[]>([]);
  const nextId = useRef(0);

  const api = useMemo<ModalApi>(() => {
    const change = (id: number, changeEntry: (entry: Entry) => Entry) =>
      setEntries(currentEntries => currentEntries.map(entry => (entry.id === id ? changeEntry(entry) : entry)));

    const open = (type: DialogType, config: ConfirmConfig): ConfirmHandle => {
      nextId.current += 1;
      const id = nextId.current;
      setEntries(currentEntries => [...currentEntries, { id, type, config, open: true }]);
      return {
        update: newConfig => change(id, entry => ({ ...entry, config: { ...entry.config, ...newConfig } })),
        destroy: () => change(id, entry => ({ ...entry, open: false }))
      };
    };

    return {
      confirm: config => open('confirm', config),
      info: config => open('info', config)
    };
  }, []);

  const contextHolder = (
    <>
      {entries.map(entry => (
        <ConfirmDialog
          key={entry.id}
          type={entry.type}
          config={entry.config}
          open={entry.open}
          onClose={() => setEntries(current => current.map(e => (e.id === entry.id ? { ...e, open: false } : e)))}
          afterClose={() => setEntries(current => current.filter(e => e.id !== entry.id))}
        />
      ))}
    </>
  );

  return [api, contextHolder];
}
