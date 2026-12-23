import React, { useState } from 'react';
import { cn } from 'cn';
import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import {
  IconAlertCircleFilled,
  IconCircleCheckFilled,
  IconCircleXFilled,
  IconInfoCircleFilled,
  IconX
} from '@tabler/icons-react';
import { noop } from '../utils/noop.ts';
import { AlertDescription, AlertTitle, Alert as UiAlert } from './ui/alert.tsx';

export type AlertType = 'info' | 'success' | 'warning' | 'error';

const VARIANTS = { info: 'default', success: 'success', warning: 'warning', error: 'destructive' } as const;
const ICONS = {
  info: IconInfoCircleFilled,
  success: IconCircleCheckFilled,
  warning: IconAlertCircleFilled,
  error: IconCircleXFilled
};
const ICON_COLORS = {
  info: 'text-primary',
  success: 'text-success',
  warning: 'text-warning',
  error: 'text-destructive'
};

type AlertProps = {
  type?: AlertType;
  message: ReactNode;
  description?: ReactNode;
  showIcon?: boolean;
  // In place of the type's icon
  icon?: ReactNode;
  closable?: boolean;
  onClose?: (event: MouseEvent<HTMLButtonElement>) => void;
  // Called after the alert has hidden itself on close
  afterClose?: () => void;
  // A control at the end, such as a button
  action?: ReactNode;
  // Full width without border and radius, as at the top of a page
  banner?: boolean;
  className?: string;
  style?: CSSProperties;
};

/*
 * A message in a tinted box: shadcn/ui's Alert with antd's layout (Phase 5, step 7): the icon, the message (larger
 * with a description) and the description, an action and a close button in a row. A closed alert hides itself.
 */
export function Alert({
  type = 'info',
  message,
  description,
  showIcon = false,
  icon,
  closable = false,
  onClose = noop,
  afterClose = noop,
  action,
  banner = false,
  className,
  style
}: AlertProps) {
  const [isClosed, setIsClosed] = useState(false);
  if (isClosed) {
    return null;
  }

  const TypeIcon = ICONS[type];
  const hasDescription = !!description;

  const handleCloseClick = (event: MouseEvent<HTMLButtonElement>) => {
    onClose(event);
    setIsClosed(true);
    afterClose();
  };

  return (
    <UiAlert
      variant={VARIANTS[type]}
      className={cn(
        'flex gap-2',
        hasDescription ? 'items-start' : 'items-center',
        banner && 'rounded-none border-0',
        className
      )}
      style={style}
    >
      {!!(showIcon || icon) && (
        <span className={cn('inline-flex leading-none', ICON_COLORS[type], hasDescription ? 'text-2xl' : 'text-sm')}>
          {icon ?? <TypeIcon size="1em" aria-hidden />}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <AlertTitle data-slot-content className={cn(hasDescription && 'mb-1')}>
          {message}
        </AlertTitle>
        {hasDescription && <AlertDescription data-slot-content>{description}</AlertDescription>}
      </div>
      {!!action && <div data-slot-content>{action}</div>}
      {!!closable && (
        <button
          type="button"
          aria-label="Close"
          className="inline-flex cursor-pointer text-xs text-muted-foreground hover:text-foreground"
          onClick={handleCloseClick}
        >
          <IconX size="1em" aria-hidden />
        </button>
      )}
    </UiAlert>
  );
}
