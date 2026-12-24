import { cn } from 'cn';
import React, { useState } from 'react';
import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import { IconX } from './icons/icons.tsx';

/*
 * A tag with the props of antd's Tag that the application uses (Phase 5, step 11), in antd's look: small text on a
 * light gray background with a border. A closable tag hides itself after onClose unless the event's default is
 * prevented, as in antd. The close icon is marked with data-slot="tag-close-icon" for the application's styles.
 * Tag.CheckableTag is a tag without a border that is switched on and off by a click (primary background when on).
 * The application's own variants (formerly the classes Tag, Tag--small, Tag--clickableInverted, Tag--selected):
 * `pill` is a rounded, borderless tag on the base background (the tags of documents), `pill-inverted` the same in a
 * light primary color for clicking (the homepage's tags), `pill-selected` in the primary color (chosen filters);
 * `size="small"` makes a pill smaller.
 */

type TagVariant = 'default' | 'pill' | 'pill-inverted' | 'pill-selected';

const VARIANT_CLASSES: Record<TagVariant, string> = {
  default: 'me-2 inline-block rounded-md border border-border bg-[#FAFAFA] px-[7px] text-[13.5px] text-foreground',
  pill: 'my-[3px] mr-(--oma-control-spacing) ml-0 flex items-center justify-center border-none border-current bg-background-base text-foreground',
  'pill-inverted':
    'my-[3px] mr-(--oma-control-spacing) ml-0 flex items-center justify-center border-none border-current bg-[#8EA5C3] text-white hovered:cursor-pointer hovered:bg-[#9FB3CC]',
  'pill-selected':
    'my-[3px] mr-(--oma-control-spacing) ml-0 flex items-center justify-center border-none border-current bg-primary text-white'
};

const PILL_SIZE_CLASSES = {
  default: 'rounded-[22px] px-4 py-[3px] text-(length:--oma-font-size-sm)',
  small: 'rounded-[6px] px-[6px] py-0 text-(length:--oma-font-size-xs)'
};

type TagProps = {
  children?: ReactNode;
  variant?: TagVariant;
  size?: 'default' | 'small';
  closable?: boolean;
  closeIcon?: ReactNode;
  onClose?: (event: MouseEvent<HTMLElement>) => void;
  onClick?: (event: MouseEvent<HTMLSpanElement>) => void;
  className?: string;
  style?: CSSProperties;
};

function Tag({
  children,
  variant = 'default',
  size = 'default',
  closable = false,
  closeIcon,
  onClose,
  onClick,
  className,
  style
}: TagProps) {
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
        'relative h-auto text-start whitespace-nowrap transition-all',
        VARIANT_CLASSES[variant],
        variant !== 'default' && PILL_SIZE_CLASSES[size],
        // After the font sizes, which cn lets drop an earlier line height
        'leading-[22.5px]',
        className
      )}
      style={style}
      onClick={onClick}
    >
      {children}
      {closable && (
        <span
          data-slot="tag-close-icon"
          className={cn(
            'ms-[3px] cursor-pointer text-[11.5px] transition-all',
            variant === 'pill-selected' ? 'pl-[3px] text-white' : 'text-black/45 hover:text-foreground'
          )}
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
