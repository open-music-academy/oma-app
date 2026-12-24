import { cn } from 'cn';
import React from 'react';
import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import { Badge } from './badge.tsx';
import { Tooltip } from './tooltip.tsx';

/*
 * Floating buttons with the props of antd's FloatButton that the application uses (Phase 5, step 11): square icon
 * buttons stacked in a white group with a shadow, fixed at the bottom right unless the group's style places it
 * elsewhere, each with an optional tooltip and badge dot, in antd's sizes (40 px buttons with a 32 px hover area).
 * A disabled button has its icon in the secondary text color, the "not allowed" cursor and no hover background, and its
 * tooltip still says why (Phase 5a fixes): the document page's styles did this for its buttons before, antd 5.21 drew
 * a disabled button like an enabled one. The disabled color also wins over an icon's own color (the favorite toggle's
 * lighter one). `blink` makes the button blink three times in the secondary dark color. A group is as high as its
 * buttons, also where its style sets the top. The parts are marked with data-slot (float-button-group, float-button,
 * float-button-body) for the application's styles.
 */

type FloatButtonProps = {
  icon?: ReactNode;
  tooltip?: ReactNode;
  badge?: { dot?: boolean };
  disabled?: boolean;
  blink?: boolean;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  className?: string;
  shape?: 'square';
};

function FloatButton({ icon, tooltip, badge, disabled = false, blink = false, onClick, className }: FloatButtonProps) {
  let body = (
    <div
      data-slot="float-button-body"
      className={cn(
        'flex size-8 items-center justify-center rounded-md bg-white transition-all duration-200',
        !disabled && 'hover:bg-black/6',
        blink && 'animate-blink'
      )}
    >
      <div className="flex min-h-10 flex-col items-center justify-center overflow-hidden px-1 py-0.5 text-center">
        <div
          data-slot-content
          className={cn(
            'm-auto w-[20.25px] text-center text-[20.25px] leading-none',
            disabled ? 'text-foreground-secondary *:text-foreground-secondary' : 'text-foreground'
          )}
        >
          {icon}
        </div>
      </div>
    </div>
  );
  // The tooltip needs a DOM element as its trigger, so it goes on the body inside the badge (antd: around the badge)
  if (tooltip) {
    body = <Tooltip title={tooltip}>{body}</Tooltip>;
  }
  if (badge) {
    body = (
      <Badge dot={badge.dot} count={badge.dot ? 1 : 0} className="size-full" style={{ top: 2.93, right: 2.93 }}>
        {body}
      </Badge>
    );
  }
  return (
    <button
      type="button"
      data-slot="float-button"
      disabled={disabled}
      className={cn(
        'static block min-h-10 w-10 cursor-pointer border-0 bg-white p-1 disabled:cursor-not-allowed',
        'first:rounded-t-[10px] last:rounded-b-[10px] not-last:border-b not-last:border-[rgba(25,25,25,0.1)]',
        blink && 'animate-blink',
        className
      )}
      onClick={onClick}
    >
      {body}
    </button>
  );
}

function FloatButtonGroup({ children, style }: { children?: ReactNode; shape?: 'square'; style?: CSSProperties }) {
  return (
    <div
      data-slot="float-button-group"
      className="fixed end-6 bottom-12 z-1000 flex h-fit min-h-10 min-w-10 flex-col items-center justify-center rounded-[10px] text-sm shadow-overlay"
      style={style}
    >
      {children}
    </div>
  );
}

FloatButton.Group = FloatButtonGroup;

export { FloatButton };
