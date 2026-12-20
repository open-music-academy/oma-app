import { cn } from 'cn';
import React, { useState } from 'react';
import type { CSSProperties, FocusEventHandler, MouseEvent, ReactNode, Ref } from 'react';
import { Switch as SwitchBox } from './ui/switch.tsx';

/*
 * A switch with the props of antd's Switch that the application uses (Phase 5, step 9), drawn with shadcn/ui's
 * Switch (Radix). onChange receives the new state first, as antd's. checkedChildren and unCheckedChildren are shown
 * inside the track, beside the handle.
 */

export type SwitchProps = {
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean, event?: MouseEvent<HTMLButtonElement>) => void;
  onClick?: (checked: boolean, event: MouseEvent<HTMLButtonElement>) => void;
  onBlur?: FocusEventHandler<HTMLButtonElement>;
  disabled?: boolean;
  size?: 'small' | 'default';
  checkedChildren?: ReactNode;
  unCheckedChildren?: ReactNode;
  className?: string;
  style?: CSSProperties;
  id?: string;
  title?: string;
  ref?: Ref<HTMLButtonElement>;
  'aria-label'?: string;
  'aria-invalid'?: boolean | 'true' | 'false';
  'aria-describedby'?: string;
};

const CHILDREN_MARGINS = {
  small: { checked: 'ms-1 me-4', unchecked: 'ms-4 me-1' },
  default: { checked: 'ms-[8.17px] me-[24.33px]', unchecked: 'ms-[24.33px] me-[8.17px]' }
};

export function Switch({
  checked,
  defaultChecked = false,
  onChange,
  onClick,
  disabled = false,
  size = 'default',
  checkedChildren,
  unCheckedChildren,
  className,
  ...props
}: SwitchProps) {
  const [uncontrolledChecked, setUncontrolledChecked] = useState(defaultChecked);
  const isChecked = checked ?? uncontrolledChecked;
  const hasChildren = !!checkedChildren || !!unCheckedChildren;

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    const nextChecked = !isChecked;
    if (checked === undefined) {
      setUncontrolledChecked(nextChecked);
    }
    onChange?.(nextChecked, event);
    onClick?.(nextChecked, event);
  };

  return (
    <SwitchBox
      {...props}
      checked={isChecked}
      disabled={disabled}
      size={size === 'small' ? 'sm' : 'default'}
      // The state changes in the click handler, so that onChange receives the click event as in antd
      onClick={event => {
        event.preventDefault();
        handleClick(event);
      }}
      className={cn('align-middle', className)}
    >
      {hasChildren
      // In the track's flow, so that it widens the track as in antd: on the handle's side, the handle and its
      // padding (antd's innerMaxMargin), on the other side half a handle (innerMinMargin), less the track's padding
      && (
        <span
          className={cn(
            'pointer-events-none flex items-center text-[13.5px] text-primary-foreground',
            CHILDREN_MARGINS[size][isChecked ? 'checked' : 'unchecked']
          )}
        >
          {isChecked ? checkedChildren : unCheckedChildren}
        </span>
      )}
    </SwitchBox>
  );
}
