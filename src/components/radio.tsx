import { cn } from 'cn';
import { RadioGroup as RadioGroupPrimitive } from 'radix-ui';
import React, { createContext, useContext, useRef, useState } from 'react';
import type { ComponentProps, CSSProperties, ReactNode, Ref } from 'react';
import { RadioDot, RadioGroupItem, radioGroupItemClassName } from './ui/radio-group.tsx';

/*
 * Radio, Radio.Group and Radio.Button with the props of antd's that the application uses (Phase 5, step 9), on
 * Radix's RadioGroup: Radio is shadcn/ui's radio in a label with its text, Radio.Button antd's button-style radio
 * (outline, or solid with buttonStyle="solid"). Radix takes string values only, so the values (strings, numbers,
 * booleans) are passed as JSON. onChange receives an event whose target holds the new value, as antd's. A tooltip
 * can wrap a Radio.Button directly: it receives the tooltip's props and ref. The checked look is keyed to
 * `aria-checked`, because a tooltip trigger sets its own `data-state` on the button.
 * The outer elements' display is an inline style: the application's LESS sets display on class names it passes to
 * the components, which antd's equally specific rules (loaded later) overrode unless marked !important; unlayered,
 * those LESS rules would win over Tailwind's classes, and an !important class would beat their !important ones.
 */

type RadioValue = string | number | boolean | null;
type RadioSize = 'small' | 'middle' | 'large';

export type RadioChangeEvent = {
  target: { value: RadioValue; checked: true; name?: string };
  stopPropagation: () => void;
  preventDefault: () => void;
};

type GroupContextValue = {
  optionType: 'default' | 'button';
  buttonStyle: 'outline' | 'solid';
  size: RadioSize;
  disabled: boolean;
  registerItemChange: (key: string, onChange: ((event: RadioChangeEvent) => void) | undefined) => void;
  isInGroup: boolean;
};

const GroupContext = createContext<GroupContextValue>({
  optionType: 'default',
  buttonStyle: 'outline',
  size: 'middle',
  disabled: false,
  registerItemChange: () => {},
  isInGroup: false
});

const toKey = (value: RadioValue | undefined) => (value === undefined ? '' : JSON.stringify(value));
const fromKey = (key: string): RadioValue => JSON.parse(key);

type RadioOption = { label: ReactNode; value: RadioValue; disabled?: boolean };

export type RadioGroupProps = {
  value?: RadioValue;
  defaultValue?: RadioValue;
  onChange?: (event: RadioChangeEvent) => void;
  options?: (RadioOption | string | number)[];
  optionType?: 'default' | 'button';
  buttonStyle?: 'outline' | 'solid';
  size?: RadioSize;
  disabled?: boolean;
  name?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  id?: string;
  'aria-label'?: string;
  'aria-invalid'?: boolean | 'true' | 'false';
  'aria-describedby'?: string;
};

function RadioGroup({
  value,
  defaultValue,
  onChange,
  options,
  optionType = 'default',
  buttonStyle = 'outline',
  size = 'middle',
  disabled = false,
  name,
  className,
  style,
  children,
  ...props
}: RadioGroupProps) {
  const [uncontrolledKey, setUncontrolledKey] = useState(toKey(defaultValue));
  const itemChangeHandlers = useRef(new Map<string, (event: RadioChangeEvent) => void>());
  const currentKey = value === undefined ? uncontrolledKey : toKey(value);

  const registerItemChange = (key: string, handler: ((event: RadioChangeEvent) => void) | undefined) => {
    if (handler) {
      itemChangeHandlers.current.set(key, handler);
    } else {
      itemChangeHandlers.current.delete(key);
    }
  };

  const handleValueChange = (key: string) => {
    if (value === undefined) {
      setUncontrolledKey(key);
    }
    const event: RadioChangeEvent = {
      target: { value: fromKey(key), checked: true, name },
      stopPropagation: () => {},
      preventDefault: () => {}
    };
    itemChangeHandlers.current.get(key)?.(event);
    onChange?.(event);
  };

  const Item = optionType === 'button' ? RadioButton : RadioBase;
  const normalizedOptions = (options ?? []).map(option =>
    typeof option === 'object' ? option : { label: option, value: option }
  );

  return (
    <GroupContext value={{ optionType, buttonStyle, size, disabled, registerItemChange, isInGroup: true }}>
      <RadioGroupPrimitive.Root
        {...props}
        data-slot="radio-group"
        name={name}
        value={currentKey}
        disabled={disabled}
        onValueChange={handleValueChange}
        className={cn('align-middle text-sm text-foreground', className)}
        style={{ display: 'inline-block', ...style }}
      >
        {normalizedOptions.map(option => (
          <Item key={toKey(option.value)} value={option.value} disabled={option.disabled}>
            {option.label}
          </Item>
        ))}
        {children}
      </RadioGroupPrimitive.Root>
    </GroupContext>
  );
}

type RadioItemProps = Omit<ComponentProps<typeof RadioGroupPrimitive.Item>, 'value' | 'onChange'> & {
  value: RadioValue;
  // Only for a radio outside a group, as in antd
  checked?: boolean;
  onChange?: (event: RadioChangeEvent) => void;
  children?: ReactNode;
  // The application's own: 'firstLine' puts the radio at the first line of a label with several lines
  align?: 'center' | 'firstLine';
  ref?: Ref<HTMLButtonElement>;
};

function useItemChange(value: RadioValue, onChange: RadioItemProps['onChange']) {
  const { registerItemChange } = useContext(GroupContext);
  registerItemChange(toKey(value), onChange);
}

function RadioBase({
  value,
  onChange,
  checked = false,
  children,
  className,
  style,
  disabled,
  align = 'center',
  ...props
}: RadioItemProps) {
  const group = useContext(GroupContext);
  useItemChange(value, onChange);
  const isDisabled = disabled ?? group.disabled;
  const alignClassName = align === 'firstLine' ? 'self-start translate-y-[3.875px]' : undefined;

  // A radio outside a group (antd allows it; Radix's item needs a group): a radio button of its own, whose onChange
  // reports being checked
  const control = group.isInGroup ? (
    <RadioGroupItem {...props} value={toKey(value)} disabled={isDisabled} className={alignClassName} />
  ) : (
    <button
      {...props}
      type="button"
      role="radio"
      aria-checked={checked}
      data-slot="radio-group-item"
      data-state={checked ? 'checked' : 'unchecked'}
      disabled={isDisabled}
      className={cn(radioGroupItemClassName, alignClassName)}
      onClick={() => {
        if (!checked) {
          onChange?.({ target: { value, checked: true }, stopPropagation: () => {}, preventDefault: () => {} });
        }
      }}
    >
      {!!checked && <RadioDot />}
    </button>
  );

  return (
    <label
      className={cn(
        'me-2 cursor-pointer items-center align-middle',
        isDisabled && 'cursor-not-allowed text-disabled',
        className
      )}
      style={{ display: 'inline-flex', ...style }}
    >
      {control}
      {children !== undefined && children !== null && <span className="px-2">{children}</span>}
    </label>
  );
}

const BUTTON_SIZES: Record<RadioSize, string> = {
  small: 'h-6 px-[7px] first-of-type:rounded-s-sm last-of-type:rounded-e-sm',
  middle: 'h-8 px-[15px] first-of-type:rounded-s-md last-of-type:rounded-e-md',
  large: 'h-10 px-[15px] text-[18px] first-of-type:rounded-s-lg last-of-type:rounded-e-lg'
};

function RadioButton({ value, onChange, children, className, disabled, ...props }: RadioItemProps) {
  const group = useContext(GroupContext);
  useItemChange(value, onChange);

  return (
    <RadioGroupPrimitive.Item
      data-slot="radio-button"
      {...props}
      style={{ display: 'inline-flex', ...props.style }}
      value={toKey(value)}
      disabled={disabled ?? group.disabled}
      className={cn(
        'relative -ms-px cursor-pointer items-center gap-2 border border-input bg-background align-middle text-sm text-foreground transition-colors outline-none select-none first-of-type:ms-0',
        'not-disabled:hover:text-primary focus-visible:z-[2] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary-border',
        'aria-checked:z-[1] aria-checked:not-disabled:border-primary',
        group.buttonStyle === 'solid'
          ? 'aria-checked:not-disabled:bg-primary aria-checked:not-disabled:text-primary-foreground aria-checked:not-disabled:hover:border-primary-hover aria-checked:not-disabled:hover:bg-primary-hover aria-checked:not-disabled:hover:text-primary-foreground'
          : 'aria-checked:not-disabled:text-primary aria-checked:not-disabled:hover:border-primary-hover aria-checked:not-disabled:hover:text-primary-hover',
        'disabled:cursor-not-allowed disabled:bg-transparent disabled:text-disabled aria-checked:disabled:bg-black/15',
        BUTTON_SIZES[group.size],
        className
      )}
    >
      {children}
    </RadioGroupPrimitive.Item>
  );
}

export const Radio = Object.assign(RadioBase, { Group: RadioGroup, Button: RadioButton });
