import { cn } from 'cn';
import React, { useState } from 'react';
import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import { IconX } from './icons/icons.tsx';

/*
 * A tag with the props of antd's Tag that the application uses (Phase 5, step 11), in antd's look: small text on a
 * light gray background with a border. A closable tag hides itself after onClose unless the event's default is
 * prevented, as in antd. The close icon is marked with data-slot="tag-close-icon" for the application's styles.
 * Tag.CheckableTag is a tag without a border that is switched on and off by a click (primary background when on).
 */

type TagProps = {
  children?: ReactNode;
  closable?: boolean;
  closeIcon?: ReactNode;
  onClose?: (event: MouseEvent<HTMLElement>) => void;
  onClick?: (event: MouseEvent<HTMLSpanElement>) => void;
  className?: string;
  style?: CSSProperties;
};

function Tag({ children, closable = false, closeIcon, onClose, onClick, className, style }: TagProps) {
  const [isVisible, setIsVisible] = useState(true);

  if (!isVisible) {
    return null;
  }

  const handleCloseClick = (event: MouseEvent<HTMLElement>) => {
    event.stopPropagation();
    onClose?.(event);
    if (!event.defaultPrevented) {
      setIsVisible(false);
    }
  };

  return (
    <span
      data-slot="tag"
      data-slot-content
      className={cn(
        'relative me-2 inline-block h-auto rounded-md border border-border bg-[#FAFAFA] px-[7px] text-start text-[13.5px] leading-[22.5px] whitespace-nowrap text-foreground transition-all',
        className
      )}
      style={style}
      onClick={onClick}
    >
      {children}
      {closable && (
        <span
          data-slot="tag-close-icon"
          className="ms-[3px] cursor-pointer text-[11.5px] text-black/45 transition-all hover:text-foreground"
          onClick={handleCloseClick}
        >
          {closeIcon ?? <IconX aria-label="Close" />}
        </span>
      )}
    </span>
  );
}

type CheckableTagProps = {
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  children?: ReactNode;
  className?: string;
};

function CheckableTag({ checked = false, onChange, children, className }: CheckableTagProps) {
  return (
    <span
      data-slot="tag"
      data-slot-content
      data-checked={checked ? '' : undefined}
      className={cn(
        'relative me-2 inline-block h-auto cursor-pointer rounded-md border border-transparent px-[7px] text-start text-[13.5px] leading-[22.5px] whitespace-nowrap transition-all',
        checked
          ? 'bg-primary text-white hover:bg-primary-hover active:bg-[#4E668A]'
          : 'bg-transparent text-foreground hover:bg-black/6 hover:text-primary active:bg-[#4E668A] active:text-white',
        className
      )}
      onClick={() => onChange?.(!checked)}
    >
      {children}
    </span>
  );
}

Tag.CheckableTag = CheckableTag;

export { Tag };
