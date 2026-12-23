import { cn } from 'cn';
import React, { createContext, useContext, useState } from 'react';
import type { CSSProperties, FocusEventHandler, ReactNode, Ref } from 'react';
import { Checkbox as CheckboxBox } from './ui/checkbox.tsx';

/*
 * Checkbox and Checkbox.Group with the props of antd's that the application uses (Phase 5, step 9), drawn with
 * shadcn/ui's Checkbox (Radix). As in antd, a checkbox with children is a label around the box and the text, and
 * onChange receives an event whose target holds the checkbox's props with the new `checked` (the piano editor reads
 * its own props from there). antd's Form.Item passes `checked` (valuePropName), onChange, id and the aria attributes.
 * The outer elements' display is an inline style: the application's LESS sets display on class names it passes to
 * the components, which antd's equally specific rules (loaded later) overrode unless marked !important; unlayered,
 * those LESS rules would win over Tailwind's classes, and an !important class would beat their !important ones.
 * The application's own prop `align="firstLine"` puts the box at the first line of a label with several lines.
 */

type CheckboxValue = string | number | boolean;

export type CheckboxChangeEvent = {
  target: CheckboxProps & { checked: boolean };
  stopPropagation: () => void;
  preventDefault: () => void;
  nativeEvent?: Event;
};

export type CheckboxProps = {
  checked?: boolean;
  defaultChecked?: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  value?: CheckboxValue;
  onChange?: (event: CheckboxChangeEvent) => void;
  onBlur?: FocusEventHandler<HTMLButtonElement>;
  onFocus?: FocusEventHandler<HTMLButtonElement>;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  id?: string;
  name?: string;
  title?: string;
  autoFocus?: boolean;
  align?: 'center' | 'firstLine';
  ref?: Ref<HTMLButtonElement>;
  'aria-label'?: string;
  'aria-invalid'?: boolean | 'true' | 'false';
  'aria-describedby'?: string;
  // Other props (the piano editor's interval data) are handed back in the change event's target
  [prop: string]: unknown;
};

type GroupContextValue = {
  value: CheckboxValue[];
  disabled: boolean;
  toggle: (value: CheckboxValue, checked: boolean) => void;
};

const NO_VALUES: CheckboxValue[] = [];

const GroupContext = createContext<GroupContextValue | null>(null);

function CheckboxBase(props: CheckboxProps) {
  const {
    checked,
    defaultChecked = false,
    indeterminate = false,
    disabled,
    value,
    onChange,
    onBlur,
    onFocus,
    children,
    className,
    style,
    id,
    name,
    title,
    autoFocus,
    align = 'center',
    ref
  } = props;
  const group = useContext(GroupContext);
  const [uncontrolledChecked, setUncontrolledChecked] = useState(defaultChecked);

  const isChecked = group && value !== undefined ? group.value.includes(value) : (checked ?? uncontrolledChecked);
  const isDisabled = disabled ?? group?.disabled ?? false;

  const handleCheckedChange = (newChecked: boolean | 'indeterminate') => {
    const nextChecked = newChecked === true;
    if (checked === undefined) {
      setUncontrolledChecked(nextChecked);
    }
    if (group && value !== undefined) {
      group.toggle(value, nextChecked);
    }
    onChange?.({
      target: { ...props, checked: nextChecked },
      stopPropagation: () => {},
      preventDefault: () => {}
    });
  };

  const ariaProps = Object.fromEntries(Object.entries(props).filter(([key]) => key.startsWith('aria-')));
  const box = (
    <CheckboxBox
      {...ariaProps}
      ref={ref}
      id={id}
      name={name}
      value={value === undefined ? undefined : String(value)}
      autoFocus={autoFocus}
      checked={indeterminate ? 'indeterminate' : isChecked}
      disabled={isDisabled}
      onCheckedChange={handleCheckedChange}
      onBlur={onBlur}
      onFocus={onFocus}
      className={align === 'firstLine' ? 'self-start translate-y-[3.875px]' : undefined}
    />
  );

  if (children === undefined || children === null) {
    return box;
  }

  return (
    <label
      className={cn(
        'cursor-pointer items-center align-middle text-sm text-foreground',
        isDisabled && 'cursor-not-allowed text-disabled',
        className
      )}
      style={{ display: 'inline-flex', ...style }}
      title={title}
    >
      {box}
      <span className="px-2">{children}</span>
    </label>
  );
}

type CheckboxOption = { label: ReactNode; value: CheckboxValue; disabled?: boolean };

export type CheckboxGroupProps = {
  value?: CheckboxValue[];
  defaultValue?: CheckboxValue[];
  onChange?: (values: CheckboxValue[]) => void;
  options?: (CheckboxOption | string | number)[];
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  id?: string;
};

function CheckboxGroup({
  value,
  defaultValue = NO_VALUES,
  onChange,
  options,
  disabled = false,
  className,
  style,
  children,
  id
}: CheckboxGroupProps) {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const currentValue = value ?? uncontrolledValue;
  const normalizedOptions = (options ?? []).map(option =>
    typeof option === 'object' ? option : { label: option, value: option }
  );

  const toggle = (optionValue: CheckboxValue, checked: boolean) => {
    const changed = checked
      ? [...currentValue.filter(v => v !== optionValue), optionValue]
      : currentValue.filter(v => v !== optionValue);
    // Keep the order of the options, as antd does
    const order = normalizedOptions.map(option => option.value);
    const sorted = order.length ? [...changed].sort((a, b) => order.indexOf(a) - order.indexOf(b)) : changed;
    if (value === undefined) {
      setUncontrolledValue(sorted);
    }
    onChange?.(sorted);
  };

  return (
    <GroupContext value={{ value: currentValue, disabled, toggle }}>
      <div id={id} className={cn('flex-wrap gap-x-2', className)} style={{ display: 'inline-flex', ...style }}>
        {normalizedOptions.map(option => (
          <CheckboxBase key={String(option.value)} value={option.value} disabled={option.disabled}>
            {option.label}
          </CheckboxBase>
        ))}
        {children}
      </div>
    </GroupContext>
  );
}

export const Checkbox = Object.assign(CheckboxBase, { Group: CheckboxGroup });
