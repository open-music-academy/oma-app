import React from 'react';
import { cn } from 'cn';
import type { MouseEvent, ReactNode } from 'react';
import { Tooltip } from './tooltip.tsx';
import { noop } from '../utils/noop.ts';

// Small icon buttons in a table row or over a tile, colored by their intent; the tooltip names their action, and so
// does their accessible name.

export const ACTION_BUTTON_INTENT = {
  default: 'default',
  info: 'info',
  success: 'success',
  warning: 'warning',
  error: 'error'
} as const;

type ActionButtonIntent = (typeof ACTION_BUTTON_INTENT)[keyof typeof ACTION_BUTTON_INTENT];

const INTENT_CLASSES: Record<ActionButtonIntent, string> = {
  default: 'text-foreground',
  info: 'text-primary',
  success: 'text-success',
  warning: 'text-warning-dark',
  error: 'text-destructive'
};

export function ActionButtonGroup({ children = null }: { children?: ReactNode }) {
  return <span className="grid auto-cols-max grid-flow-col items-center gap-control">{children}</span>;
}

type ActionButtonProps = {
  title?: string;
  icon?: ReactNode;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
  intent?: ActionButtonIntent;
  overlay?: boolean;
  disabled?: boolean;
};

function ActionButton({
  title = '',
  icon = null,
  onClick = noop,
  intent = ACTION_BUTTON_INTENT.default,
  overlay = false,
  disabled = false
}: ActionButtonProps) {
  const classes = cn(
    'inline-flex items-center justify-center no-underline hovered:rounded-md active:rounded-md',
    disabled ? 'text-disabled hovered:cursor-not-allowed active:cursor-not-allowed' : INTENT_CLASSES[intent],
    overlay
      ? 'size-[calc(var(--oma-control-height-sm)-2px)] rounded-md bg-white opacity-90 [box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-border)]'
      : 'size-(--oma-control-height-sm)',
    disabled
      ? 'hovered:bg-transparent hovered:[box-shadow:none] active:bg-transparent active:[box-shadow:none]'
      : 'hovered:bg-white hovered:[box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-border-dark)] active:bg-white active:[box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-border-dark)]'
  );

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!disabled) {
      onClick(event);
    }
  };

  return (
    <Tooltip title={title}>
      <a role="button" aria-label={title || undefined} className={classes} onClick={handleClick}>
        {icon}
      </a>
    </Tooltip>
  );
}

export default ActionButton;
