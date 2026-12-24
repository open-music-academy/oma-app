import { cn } from 'cn';
import React, { useLayoutEffect, useRef, useState } from 'react';
import type { ChangeEvent, ComponentProps, KeyboardEvent, ReactNode, Ref } from 'react';
import { IconCircleXFilled, IconEye, IconEyeOff } from './icons/icons.tsx';
import { useFormItem } from './form-item-context.ts';

/*
 * Text fields with the props of antd's Input, Input.TextArea and Input.Password that the application uses (Phase 5,
 * step 9), drawn like shadcn/ui's Input (adapted to antd's look, D-060). The ref is the native element. antd's
 * Form.Item passes value, onChange, id and the aria attributes, which reach the native element, so the fields work
 * inside antd's forms until step 10 replaces them.
 */

export type InputSize = 'small' | 'middle' | 'large';
type Status = '' | 'error' | 'warning';

// The border box shared by the field itself and by the wrapper around a field with prefix, suffix or count
const BOX =
  'w-full min-w-0 rounded-md border border-input bg-background text-sm text-foreground transition-all outline-none';
const BOX_STATES =
  'not-disabled:hover:border-primary-hover focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary-outline disabled:cursor-not-allowed disabled:bg-transparent disabled:text-disabled aria-invalid:border-destructive aria-invalid:not-disabled:hover:border-destructive-border-hover aria-invalid:focus-visible:border-destructive aria-invalid:focus-visible:ring-destructive-outline';
// The same states for a wrapper, reacting to the field inside it
const WRAPPER_STATES =
  'not-has-disabled:hover:border-primary-hover has-focus-visible:border-primary has-focus-visible:ring-2 has-focus-visible:ring-primary-outline has-disabled:cursor-not-allowed has-disabled:bg-transparent has-disabled:text-disabled has-aria-invalid:border-destructive has-aria-invalid:has-focus-visible:ring-destructive-outline';
// The warning status in the application's darker warning color (antd's was lighter), also on the addons; the URL input
// marks an insecure URL with it
const WARNING = 'border-warning-dark not-disabled:hover:border-warning-dark focus-visible:border-warning-dark';
// Large controls use antd's fontSizeLG, derived from 15.5 px: 18 px
const SIZES: Record<InputSize, string> = {
  small: 'h-6 rounded-sm px-[7px]',
  middle: 'h-8 px-[11px] py-1',
  large: 'h-10 rounded-lg px-[11px] text-[18px]'
};
const PLACEHOLDER = 'placeholder:text-placeholder';

// antd's showCount: true, or a formatter that renders the count itself (the application positions it below the field)
type ShowCount = boolean | { formatter: (info: { count: number; maxLength?: number; value: string }) => ReactNode };

function renderCount(showCount: ShowCount, length: number, maxLength: number | undefined, value: unknown) {
  if (typeof showCount === 'object') {
    return showCount.formatter({ count: length, maxLength, value: String(value ?? '') });
  }
  return maxLength ? `${length} / ${maxLength}` : length;
}

// The control's own status, or else the status of the form item it is in
function useStatusProps(status: Status | undefined) {
  const formItem = useFormItem();
  return (status ?? formItem?.status) === 'error' ? { 'aria-invalid': true } : {};
}

// The event antd hands to onChange when the clear icon empties a field: a copy of the field with an empty value
function createClearEvent(element: HTMLInputElement | HTMLTextAreaElement) {
  const target = element.cloneNode(true) as HTMLInputElement;
  target.value = '';
  return { target, currentTarget: target, type: 'change' } as unknown as ChangeEvent<HTMLInputElement>;
}

function setRef<T>(ref: Ref<T> | undefined, value: T) {
  if (typeof ref === 'function') {
    ref(value);
  } else if (ref) {
    ref.current = value;
  }
}

function useValueLength(value: unknown, defaultValue: unknown) {
  const [uncontrolledLength, setUncontrolledLength] = useState(String(defaultValue ?? '').length);
  const length = value === undefined ? uncontrolledLength : String(value ?? '').length;
  return [length, setUncontrolledLength] as const;
}

type AddonProps = {
  children: ReactNode;
  side: 'before' | 'after';
  variant: 'default' | 'secondary';
  isWarning: boolean;
  isDisabled: boolean;
};

function Addon({ children, side, variant, isWarning, isDisabled }: AddonProps) {
  return (
    <span
      data-slot="input-addon"
      className={cn(
        'flex shrink-0 items-center border border-input bg-black/2 px-[11px] text-sm text-foreground',
        side === 'before' ? 'rounded-s-md border-e-0' : 'rounded-e-md border-s-0',
        variant === 'secondary' && (isDisabled ? 'cursor-not-allowed bg-disabled' : 'bg-secondary-light'),
        isWarning && 'border-warning-dark'
      )}
    >
      {children}
    </span>
  );
}

export type InputProps = Omit<ComponentProps<'input'>, 'size' | 'prefix'> & {
  size?: InputSize;
  status?: Status;
  prefix?: ReactNode;
  suffix?: ReactNode;
  addonBefore?: ReactNode;
  addonAfter?: ReactNode;
  // The application's own: 'secondary' draws the addons on the light secondary background (the Markdown help)
  addonVariant?: 'default' | 'secondary';
  allowClear?: boolean;
  showCount?: ShowCount;
  onPressEnter?: (event: KeyboardEvent<HTMLInputElement>) => void;
};

function InputBase({
  type = 'text',
  size = 'middle',
  status,
  prefix,
  suffix,
  addonBefore,
  addonAfter,
  addonVariant = 'default',
  allowClear = false,
  showCount = false,
  onPressEnter,
  className,
  style,
  ref,
  ...props
}: InputProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [length, setLength] = useValueLength(props.value, props.defaultValue);
  const statusPropsValue = useStatusProps(status);
  const hasAffix = !!prefix || !!suffix || allowClear || showCount;
  const hasAddon = !!addonBefore || !!addonAfter;

  const handleRef = (element: HTMLInputElement | null) => {
    inputRef.current = element;
    setRef(ref, element);
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setLength(event.target.value.length);
    props.onChange?.(event);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      onPressEnter?.(event);
    }
    props.onKeyDown?.(event);
  };

  const handleClear = () => {
    const input = inputRef.current;
    if (!input) {
      return;
    }
    if (props.value === undefined) {
      input.value = '';
    }
    setLength(0);
    props.onChange?.(createClearEvent(input));
    input.focus();
  };

  const groupClasses = cn(hasAddon && 'rounded-none first:rounded-s-md last:rounded-e-md');
  const input = (
    <input
      data-slot="input"
      {...statusPropsValue}
      {...props}
      // antd writes the type always; code finds fields by input[type=text]
      type={type}
      ref={handleRef}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      className={
        hasAffix
          ? cn(
              'h-full w-full min-w-0 flex-1 border-0 bg-transparent p-0 outline-none disabled:cursor-not-allowed',
              PLACEHOLDER
            )
          : cn(
              BOX,
              BOX_STATES,
              SIZES[size],
              PLACEHOLDER,
              status === 'warning' && WARNING,
              groupClasses,
              !hasAddon && className
            )
      }
      style={hasAffix || hasAddon ? undefined : style}
    />
  );

  const maxLength = props.maxLength;
  const field = hasAffix ? (
    <span
      data-slot="input-affix"
      className={cn(
        BOX,
        WRAPPER_STATES,
        SIZES[size],
        'relative inline-flex cursor-text items-center gap-1',
        status === 'warning' && WARNING,
        groupClasses,
        !hasAddon && className
      )}
      style={hasAddon ? undefined : style}
      onMouseDown={event => {
        if (event.target !== inputRef.current) {
          event.preventDefault();
          inputRef.current?.focus();
        }
      }}
    >
      {!!prefix && <span className="flex shrink-0 items-center">{prefix}</span>}
      {input}
      {!!allowClear && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Clear"
          className={cn(
            'flex shrink-0 cursor-pointer items-center text-placeholder hover:text-black/45',
            (length === 0 || props.disabled || props.readOnly) && 'invisible'
          )}
          onClick={handleClear}
        >
          <IconCircleXFilled />
        </button>
      )}
      {!!showCount && (
        <span className="shrink-0 text-black/45">{renderCount(showCount, length, maxLength, props.value)}</span>
      )}
      {!!suffix && <span className="flex shrink-0 items-center">{suffix}</span>}
    </span>
  ) : (
    input
  );

  if (!hasAddon) {
    return field;
  }

  return (
    <span data-slot="input-group" className={cn('flex w-full items-stretch', className)} style={style}>
      {!!addonBefore && (
        <Addon side="before" variant={addonVariant} isWarning={status === 'warning'} isDisabled={!!props.disabled}>
          {addonBefore}
        </Addon>
      )}
      {field}
      {!!addonAfter && (
        <Addon side="after" variant={addonVariant} isWarning={status === 'warning'} isDisabled={!!props.disabled}>
          {addonAfter}
        </Addon>
      )}
    </span>
  );
}

type AutoSize = boolean | { minRows?: number; maxRows?: number };

export type TextAreaProps = ComponentProps<'textarea'> & {
  status?: Status;
  // As antd's: 'borderless' has no border, focus ring or background (for a text area inside a box of its own)
  variant?: 'outlined' | 'borderless';
  autoSize?: AutoSize;
  showCount?: ShowCount;
  onPressEnter?: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
};

// Sets the height of a textarea to its content, between the given rows, as antd's autoSize does
function resizeTextArea(textarea: HTMLTextAreaElement, autoSize: AutoSize) {
  const { minRows = 1, maxRows = Number.POSITIVE_INFINITY } = typeof autoSize === 'object' ? autoSize : {};
  const computed = window.getComputedStyle(textarea);
  const padding = Number.parseFloat(computed.paddingTop) + Number.parseFloat(computed.paddingBottom);
  const extra = padding + Number.parseFloat(computed.borderTopWidth) + Number.parseFloat(computed.borderBottomWidth);
  // A row as antd measured it: the scroll height of one row (with the padding, in whole pixels) without the padding,
  // 24.4 instead of 24.36 px, so that a field at its minimum is as high as in the old app (54.4 px for two rows)
  const lineHeight =
    Math.round((Number.parseFloat(computed.lineHeight) || Number.parseFloat(computed.fontSize) * 1.5715) + padding)
    - padding;

  // At height 0 the scroll height is the content's (with padding); at 'auto' it would be at least the default two rows.
  // The box's transition would animate the height instead of setting it, so that the scroll height read at "0" would
  // still be the old height and the field would never shrink: it is switched off while the height is set
  const { transition } = textarea.style;
  textarea.style.transition = 'none';
  textarea.style.height = '0px';
  const contentHeight =
    textarea.scrollHeight + Number.parseFloat(computed.borderTopWidth) + Number.parseFloat(computed.borderBottomWidth);
  const height = Math.min(Math.max(contentHeight, minRows * lineHeight + extra), maxRows * lineHeight + extra);
  textarea.style.height = `${height}px`;
  textarea.style.overflowY = contentHeight > height ? 'auto' : 'hidden';
  // Reading the height applies it without a transition before the transition comes back
  textarea.getBoundingClientRect();
  textarea.style.transition = transition;
}

function TextArea({
  status,
  variant = 'outlined',
  autoSize,
  showCount = false,
  onPressEnter,
  className,
  style,
  ref,
  ...props
}: TextAreaProps) {
  const textAreaRef = useRef<HTMLTextAreaElement | null>(null);
  const [length, setLength] = useValueLength(props.value, props.defaultValue);
  const statusPropsValue = useStatusProps(status);

  useLayoutEffect(() => {
    const textarea = textAreaRef.current;
    if (!textarea || !autoSize) {
      return undefined;
    }
    resizeTextArea(textarea, autoSize);
    const observer = new ResizeObserver(() => resizeTextArea(textarea, autoSize));
    observer.observe(textarea);
    return () => observer.disconnect();
  });

  const handleRef = (element: HTMLTextAreaElement | null) => {
    textAreaRef.current = element;
    setRef(ref, element);
  };

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setLength(event.target.value.length);
    props.onChange?.(event);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter') {
      onPressEnter?.(event);
    }
    props.onKeyDown?.(event);
  };

  const textarea = (
    <textarea
      data-slot="textarea"
      {...statusPropsValue}
      {...props}
      ref={handleRef}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      className={cn(
        BOX,
        variant === 'borderless'
          ? 'border-none bg-transparent disabled:cursor-not-allowed disabled:text-disabled'
          : BOX_STATES,
        PLACEHOLDER,
        'block px-[11px] py-[2.8px]',
        !!autoSize && 'resize-none',
        status === 'warning' && WARNING,
        !showCount && className
      )}
      style={showCount ? undefined : style}
    />
  );

  if (!showCount) {
    return textarea;
  }

  return (
    <div data-slot="textarea-count" className={cn('relative', className)} style={style}>
      {textarea}
      <span className="pointer-events-none absolute end-0 -bottom-[1.6em] text-black/45">
        {renderCount(showCount, length, props.maxLength, props.value)}
      </span>
    </div>
  );
}

export type PasswordProps = Omit<InputProps, 'type' | 'suffix'> & {
  iconRender?: (visible: boolean) => ReactNode;
};

function defaultIconRender(visible: boolean) {
  return visible ? <IconEye aria-label="Hide password" /> : <IconEyeOff aria-label="Show password" />;
}

function Password({ iconRender = defaultIconRender, ...props }: PasswordProps) {
  const [visible, setVisible] = useState(false);
  return (
    <InputBase
      {...props}
      type={visible ? 'text' : 'password'}
      suffix={
        <span
          className="flex cursor-pointer items-center text-black/45 hover:text-black/85"
          onMouseDown={event => event.preventDefault()}
          onClick={() => setVisible(value => !value)}
        >
          {iconRender(visible)}
        </span>
      }
    />
  );
}

export const Input = Object.assign(InputBase, { TextArea, Password });
