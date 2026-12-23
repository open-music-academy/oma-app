import { cn } from 'cn';
import { Command as CommandPrimitive } from 'cmdk';
import { useTranslation } from 'react-i18next';
import { Popover as PopoverPrimitive } from 'radix-ui';
import React, { Children, isValidElement, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, FocusEvent, KeyboardEvent, MouseEvent, ReactElement, ReactNode, Ref } from 'react';
import { CheckMarkIcon, ChevronDownIcon, CircleXFilledIcon, SearchIcon, SpinIcon, XIcon } from './icons/icons.tsx';
import {
  Select as SelectRoot,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue
} from './ui/select.tsx';
import { useFormItem, useFormItemAriaProps } from './form-item-context.ts';

/*
 * A select with the props of antd's Select that the application uses (Phase 5, step 9). A select with one value and
 * no search is shadcn/ui's Select (Radix). A select with a search field or several values ("multiple", "tags") is a
 * combobox in shadcn/ui's way (D-063): cmdk's list in a Radix popover, with the search field inside the box as in
 * antd, the chosen values as tags before it. Options come from `options` (also grouped) or from Select.Option
 * children, as in antd; onChange and onSelect receive the value and the option. As in antd, a select inside a
 * form item is as wide as the form field, elsewhere as wide as its content.
 * The outer elements' display is an inline style: the application's LESS sets display on class names it passes to
 * the components, which antd's equally specific rules (loaded later) overrode unless marked !important; unlayered,
 * those LESS rules would win over Tailwind's classes, and an !important class would beat their !important ones.
 */

type OptionValue = string | number | boolean | null;
type LabeledValue = { key?: string; value?: OptionValue; label?: ReactNode };
type SelectValueProp = OptionValue | OptionValue[] | LabeledValue | undefined;

export type SelectOption = {
  value?: OptionValue;
  label?: ReactNode;
  title?: string;
  key?: string;
  disabled?: boolean;
  options?: SelectOption[];
  children?: ReactNode;
  [prop: string]: unknown;
};

type NormalizedOption = SelectOption & { kind: 'option'; value: OptionValue; itemKey: string };
type NormalizedGroup = { kind: 'group'; group: SelectOption; options: NormalizedOption[] };
type NormalizedEntry = NormalizedOption | NormalizedGroup;

export type SelectProps = {
  value?: SelectValueProp;
  defaultValue?: SelectValueProp;
  onChange?: (value: SelectValueProp, option?: SelectOption | SelectOption[]) => void;
  onSelect?: (value: OptionValue, option: SelectOption) => void;
  onSearch?: (searchText: string) => void;
  onClear?: () => void;
  onBlur?: (event: FocusEvent<HTMLElement>) => void;
  options?: SelectOption[];
  children?: ReactNode;
  mode?: 'multiple' | 'tags' | null;
  showSearch?: boolean;
  filterOption?: boolean | ((input: string, option: SelectOption) => boolean);
  optionFilterProp?: string;
  optionLabelProp?: string;
  optionRender?: (option: { data: SelectOption; label: ReactNode; value: OptionValue }) => ReactNode;
  placeholder?: ReactNode;
  disabled?: boolean;
  loading?: boolean;
  allowClear?: boolean;
  notFoundContent?: ReactNode;
  size?: 'small' | 'middle' | 'large';
  variant?: 'outlined' | 'borderless';
  placement?: 'bottomLeft' | 'bottomRight' | 'topLeft' | 'topRight';
  popupMatchSelectWidth?: boolean;
  tokenSeparators?: string[];
  autoFocus?: boolean;
  defaultOpen?: boolean;
  autoComplete?: string;
  className?: string;
  style?: CSSProperties;
  id?: string;
  ref?: Ref<HTMLElement>;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-invalid'?: boolean | 'true' | 'false';
  'aria-describedby'?: string;
  'aria-required'?: boolean | 'true' | 'false';
};

const toKey = (value: OptionValue) => JSON.stringify(value);

function isLabeledValue(value: SelectValueProp): value is LabeledValue {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function rawValueOf(value: SelectValueProp): OptionValue | OptionValue[] | undefined {
  return isLabeledValue(value) ? (value.value ?? value.key ?? null) : value;
}

// Select.Option elements become options like those of the `options` prop: the children are the label
function optionsFromChildren(children: ReactNode): SelectOption[] {
  return Children.toArray(children)
    .filter((child): child is ReactElement<SelectOption> => isValidElement(child))
    .map(child => {
      const key = child.key === null ? undefined : String(child.key).replace(/^\.\$/, '');
      return { ...child.props, key, value: child.props.value ?? key ?? null, label: child.props.children };
    });
}

// An option without a label shows its value, as in antd
function normalizeOption(option: SelectOption): NormalizedOption {
  const value = option.value ?? null;
  const label = option.label ?? (value === null ? null : String(value));
  return { ...option, kind: 'option', value, label, itemKey: toKey(value) };
}

function normalize(options: SelectOption[]): NormalizedEntry[] {
  return options.map(option =>
    option.options
      ? { kind: 'group', group: option, options: option.options.map(normalizeOption) }
      : normalizeOption(option)
  );
}

function flatten(entries: NormalizedEntry[]): NormalizedOption[] {
  return entries.flatMap(entry => (entry.kind === 'group' ? entry.options : [entry]));
}

function textOf(node: unknown): string {
  if (node === null || node === undefined || typeof node === 'boolean') {
    return '';
  }
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(textOf).join('');
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return textOf(node.props.children);
  }
  return '';
}

// A form item makes its select as wide as the field, as antd's did
function useIsInFormItem() {
  return !!useFormItem();
}

function NotFound({ content }: { content: ReactNode }) {
  const { t } = useTranslation('common');
  if (content === null) {
    return null;
  }
  return <div className="px-3 py-1.5 text-sm text-placeholder">{content ?? t('noData')}</div>;
}

export function Select(props: SelectProps) {
  const { mode, showSearch } = props;
  return mode === 'multiple' || mode === 'tags' || showSearch ? (
    <ComboboxSelect {...props} />
  ) : (
    <SimpleSelect {...props} />
  );
}

function SimpleSelect({
  // Only for ComboboxSelect; kept out of the props passed to the DOM
  mode: _mode,
  showSearch: _showSearch,
  onSearch: _onSearch,
  filterOption: _filterOption,
  optionFilterProp: _optionFilterProp,
  tokenSeparators: _tokenSeparators,
  value,
  defaultValue,
  onChange,
  onSelect,
  onClear,
  onBlur,
  options,
  children,
  optionLabelProp,
  optionRender,
  placeholder,
  disabled = false,
  loading = false,
  allowClear = false,
  notFoundContent,
  size = 'middle',
  variant = 'outlined',
  placement = 'bottomLeft',
  popupMatchSelectWidth = true,
  autoFocus,
  defaultOpen,
  className,
  style,
  ref,
  ...ownAriaProps
}: SelectProps) {
  const ariaProps = useFormItemAriaProps(ownAriaProps);
  const isInFormItem = useIsInFormItem();
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const currentValue = value === undefined ? uncontrolledValue : value;
  const entries = normalize(options ?? optionsFromChildren(children));
  const allOptions = flatten(entries);
  const rawValue = rawValueOf(currentValue) as OptionValue | undefined;
  const hasValue = rawValue !== undefined && rawValue !== null;
  const selectedOption = hasValue ? allOptions.find(option => option.value === rawValue) : undefined;

  let selectedLabel: ReactNode = isLabeledValue(currentValue)
    ? (currentValue.label ?? String(rawValue))
    : String(rawValue);
  if (selectedOption) {
    selectedLabel = optionLabelProp ? (selectedOption[optionLabelProp] as ReactNode) : selectedOption.label;
  }

  const handleValueChange = (itemKey: string) => {
    const option = allOptions.find(o => o.itemKey === itemKey);
    if (!option) {
      return;
    }
    if (value === undefined) {
      setUncontrolledValue(option.value);
    }
    onChange?.(option.value, option);
    onSelect?.(option.value, option);
  };

  const handleClear = (event: MouseEvent) => {
    event.stopPropagation();
    if (value === undefined) {
      setUncontrolledValue(undefined);
    }
    onChange?.(undefined, undefined);
    onClear?.();
  };

  const renderItem = (option: NormalizedOption) => (
    <SelectItem key={option.itemKey} value={option.itemKey} disabled={option.disabled} title={option.title}>
      {optionRender ? optionRender({ data: option, label: option.label, value: option.value }) : option.label}
    </SelectItem>
  );

  return (
    <div
      className={cn('group/select relative align-middle', isInFormItem && 'w-full', className)}
      style={{ display: isInFormItem ? 'flex' : 'inline-flex', ...style }}
    >
      <SelectRoot
        value={hasValue ? (selectedOption?.itemKey ?? toKey(rawValue)) : ''}
        onValueChange={handleValueChange}
        disabled={disabled}
        defaultOpen={defaultOpen}
      >
        <SelectTrigger
          {...ariaProps}
          ref={ref as Ref<HTMLButtonElement>}
          autoFocus={autoFocus}
          onBlur={onBlur}
          size={size === 'small' ? 'sm' : 'default'}
          icon={
            loading ? (
              <span className="flex size-5 items-center justify-center text-placeholder">
                <SpinIcon spin />
              </span>
            ) : undefined
          }
          className={cn(
            'w-full min-w-0',
            size === 'large' && 'h-10! rounded-lg text-[18px]',
            variant === 'borderless'
              && 'border-transparent not-disabled:hover:border-transparent focus-visible:border-transparent focus-visible:ring-0 data-[state=open]:border-transparent data-[state=open]:ring-0'
          )}
        >
          <SelectValue placeholder={placeholder}>{hasValue ? selectedLabel : undefined}</SelectValue>
        </SelectTrigger>
        <SelectContent
          align={placement.endsWith('Right') ? 'end' : 'start'}
          side={placement.startsWith('top') ? 'top' : 'bottom'}
          className={cn(!popupMatchSelectWidth && 'w-auto')}
          // Escape closes only the list, as in antd, not a dialog around the select
          onEscapeKeyDown={event => event.stopPropagation()}
        >
          {allOptions.length === 0 && <NotFound content={notFoundContent} />}
          {entries.map(entry =>
            entry.kind === 'group' ? (
              <SelectGroup key={entry.group.key ?? textOf(entry.group.label)}>
                <SelectLabel>{entry.group.label}</SelectLabel>
                {entry.options.map(renderItem)}
              </SelectGroup>
            ) : (
              renderItem(entry)
            )
          )}
        </SelectContent>
      </SelectRoot>
      {!!allowClear && hasValue && !disabled && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="close-circle"
          className="absolute end-[11px] top-1/2 flex -translate-y-1/2 cursor-pointer items-center bg-background text-placeholder opacity-0 group-hover/select:opacity-100 hover:text-black/45"
          onClick={handleClear}
        >
          <CircleXFilledIcon />
        </button>
      )}
    </div>
  );
}

function ComboboxSelect({
  // Read by Select to choose this variant, or not supported here; kept out of the props passed to the DOM
  showSearch: _showSearch,
  variant: _variant,
  value,
  defaultValue,
  onChange,
  onSelect,
  onSearch,
  onClear,
  onBlur,
  options,
  children,
  mode = null,
  filterOption = true,
  optionFilterProp,
  optionLabelProp,
  optionRender,
  placeholder,
  disabled = false,
  loading = false,
  allowClear = false,
  notFoundContent,
  size = 'middle',
  placement = 'bottomLeft',
  popupMatchSelectWidth = true,
  tokenSeparators,
  autoFocus,
  defaultOpen = false,
  className,
  style,
  ref,
  ...ownAriaProps
}: SelectProps) {
  const ariaProps = useFormItemAriaProps(ownAriaProps);
  const isMultiple = mode === 'multiple' || mode === 'tags';
  const isInFormItem = useIsInFormItem();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(defaultOpen);
  const [search, setSearch] = useState('');
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);

  const currentValue = value === undefined ? uncontrolledValue : value;
  const entries = normalize(options ?? optionsFromChildren(children));
  const allOptions = flatten(entries);
  const rawValue = rawValueOf(currentValue);
  let selectedValues: OptionValue[] = [];
  if (isMultiple) {
    selectedValues = Array.isArray(rawValue) ? rawValue : [];
  } else if (rawValue !== undefined && rawValue !== null) {
    selectedValues = [rawValue as OptionValue];
  }

  const labelOf = (optionValue: OptionValue) => {
    const option = allOptions.find(o => o.value === optionValue);
    if (option) {
      return optionLabelProp ? (option[optionLabelProp] as ReactNode) : option.label;
    }
    if (!isMultiple && isLabeledValue(currentValue)) {
      return currentValue.label ?? String(optionValue);
    }
    return String(optionValue);
  };

  const matches = (option: NormalizedOption) => {
    if (!search || filterOption === false) {
      return true;
    }
    if (typeof filterOption === 'function') {
      return filterOption(search, option);
    }
    const needle = search.toLowerCase();
    const haystack = optionFilterProp
      ? textOf(option[optionFilterProp])
      : `${textOf(option.label)} ${option.value === null ? '' : String(option.value)}`;
    return haystack.toLowerCase().includes(needle);
  };

  const commit = (newValues: OptionValue[]) => {
    const newValue = isMultiple ? newValues : (newValues[0] ?? undefined);
    if (value === undefined) {
      setUncontrolledValue(newValue);
    }
    const newOptions = newValues.map(v => allOptions.find(o => o.value === v) ?? { value: v, label: String(v) });
    onChange?.(newValue, isMultiple ? newOptions : newOptions[0]);
  };

  const updateSearch = (text: string) => {
    setSearch(text);
    onSearch?.(text);
  };

  const choose = (optionValue: OptionValue) => {
    const option = allOptions.find(o => o.value === optionValue) ?? { value: optionValue, label: String(optionValue) };
    if (isMultiple) {
      const isSelected = selectedValues.includes(optionValue);
      commit(isSelected ? selectedValues.filter(v => v !== optionValue) : [...selectedValues, optionValue]);
      if (!isSelected) {
        onSelect?.(optionValue, option);
      }
      if (search) {
        updateSearch('');
      }
      inputRef.current?.focus();
    } else {
      commit([optionValue]);
      onSelect?.(optionValue, option);
      setSearch('');
      setOpen(false);
    }
  };

  const addTags = (texts: string[]) => {
    const newTags = texts.map(text => text.trim()).filter(text => text && !selectedValues.includes(text));
    if (newTags.length) {
      commit([...selectedValues, ...newTags]);
      for (const tag of newTags) {
        onSelect?.(tag, { value: tag, label: tag });
      }
    }
    updateSearch('');
  };

  const handleSearchChange = (text: string) => {
    setOpen(true);
    const separator = mode === 'tags' ? tokenSeparators?.find(s => text.includes(s)) : undefined;
    if (separator) {
      const pattern = new RegExp(`[${tokenSeparators?.map(s => s.replace(/[\\\]^-]/g, '\\$&')).join('')}]`);
      addTags(text.split(pattern));
    } else {
      updateSearch(text);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' && !open) {
      setOpen(true);
    } else if (event.key === 'Enter' && mode === 'tags' && search.trim()) {
      event.preventDefault();
      addTags([search]);
      setOpen(true);
    } else if (event.key === 'Enter' && !open) {
      // As in antd, Enter opens a closed select (it may have closed when a dialog around it took the focus)
      event.preventDefault();
      setOpen(true);
    } else if (event.key === 'Backspace' && isMultiple && !search && selectedValues.length) {
      commit(selectedValues.slice(0, -1));
    }
  };

  const handleClear = (event: MouseEvent) => {
    event.stopPropagation();
    commit([]);
    updateSearch('');
    onClear?.();
  };

  const handleBoxMouseDown = (event: MouseEvent) => {
    if (disabled) {
      return;
    }
    if (event.target !== inputRef.current) {
      event.preventDefault();
    }
    inputRef.current?.focus();
    setOpen(wasOpen => (isMultiple ? true : !wasOpen));
  };

  const handleBlur = (event: FocusEvent<HTMLInputElement>) => {
    if (search && !isMultiple) {
      setSearch('');
    }
    onBlur?.(event);
  };

  const visibleEntries = entries
    .map(entry => (entry.kind === 'group' ? { ...entry, options: entry.options.filter(matches) } : entry))
    .filter(entry => (entry.kind === 'group' ? entry.options.length > 0 : matches(entry)));
  const showTagItem = mode === 'tags' && !!search.trim() && !allOptions.some(o => o.value === search.trim());
  const hasVisibleItems = showTagItem || visibleEntries.length > 0;
  const showsLabel = !isMultiple && !search && selectedValues.length > 0;
  const showsPlaceholder = !search && selectedValues.length === 0;
  // As in antd, the select is open (aria-expanded) even when its popup shows nothing: no options and no text for that
  const isExpanded = open && !disabled;
  const isOpen = isExpanded && (hasVisibleItems || loading || notFoundContent !== null);

  // Escape closes only the list while the select is open, not a dialog around it (as in antd). Radix's layers (its
  // popover, a dialog around the select) handle Escape in a capture listener on the document, so the select handles it
  // before them, in a capture listener on the window, and stops it there.
  useEffect(() => {
    if (!isExpanded) {
      return undefined;
    }
    const closeOnEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && event.target === inputRef.current) {
        event.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', closeOnEscape, true);
    return () => window.removeEventListener('keydown', closeOnEscape, true);
  }, [isExpanded]);

  // cmdk sets some attributes of its field after the props: it marks the field as always expanded, gives it an own id
  // and names it by its own empty label. The field must say whether the select is open (the e2e tests rely on it),
  // keep the id that antd's Form.Item gives it (its label points there) and be named by that label.
  const { id, 'aria-labelledby': ariaLabelledBy } = ariaProps as { id?: string; 'aria-labelledby'?: string };
  useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input) {
      return;
    }
    input.setAttribute('aria-expanded', String(isExpanded));
    if (id) {
      input.id = id;
    }
    if (ariaLabelledBy) {
      input.setAttribute('aria-labelledby', ariaLabelledBy);
    } else {
      input.removeAttribute('aria-labelledby');
    }
  });

  const SIZES = {
    small: 'min-h-6 rounded-sm px-[7px]',
    middle: 'min-h-8 px-[11px]',
    large: 'min-h-10 rounded-lg px-[11px] text-[18px]'
  };

  const renderItem = (option: NormalizedOption) => {
    const isSelected = selectedValues.includes(option.value);
    return (
      <CommandPrimitive.Item
        key={option.itemKey}
        value={option.itemKey}
        disabled={option.disabled}
        title={option.title}
        data-checked={isSelected}
        onSelect={() => choose(option.value)}
        className="relative flex w-full cursor-pointer items-center gap-1.5 rounded-sm px-3 py-[3.8px] text-sm outline-hidden select-none data-selected:bg-item-hover data-[checked=true]:bg-primary-background data-[checked=true]:font-medium data-[disabled=true]:pointer-events-none data-[disabled=true]:text-disabled"
      >
        <span className="min-w-0 flex-1 truncate">
          {optionRender ? optionRender({ data: option, label: option.label, value: option.value }) : option.label}
        </span>
        {!!isMultiple && isSelected && <CheckMarkIcon className="text-primary" />}
      </CommandPrimitive.Item>
    );
  };

  let suffixIcon: ReactNode;
  if (loading) {
    suffixIcon = <SpinIcon spin />;
  } else if (!isMultiple) {
    suffixIcon = isExpanded ? <SearchIcon /> : <ChevronDownIcon />;
  }

  return (
    <CommandPrimitive
      shouldFilter={false}
      loop={false}
      className={cn('group/select relative align-middle', isInFormItem && 'w-full', className)}
      style={{ display: isInFormItem ? 'flex' : 'inline-flex', ...style }}
    >
      <PopoverPrimitive.Root open={isOpen} onOpenChange={setOpen}>
        <PopoverPrimitive.Anchor asChild>
          <div
            ref={boxRef}
            data-slot="select-box"
            className={cn(
              'flex w-full min-w-0 cursor-text flex-wrap items-center gap-1 rounded-md border border-input bg-background py-[2px] text-sm text-foreground transition-all',
              'not-has-disabled:hover:border-primary-hover has-focus-visible:border-primary has-focus-visible:ring-2 has-focus-visible:ring-primary-outline has-aria-invalid:border-destructive has-aria-invalid:has-focus-visible:ring-destructive-outline',
              isExpanded && 'border-primary ring-2 ring-primary-outline',
              disabled && 'cursor-not-allowed bg-transparent text-disabled',
              SIZES[size],
              isMultiple && 'ps-1'
            )}
            onMouseDown={handleBoxMouseDown}
          >
            {!!isMultiple
              && selectedValues.map(selectedValue => (
                <span
                  key={toKey(selectedValue)}
                  data-slot="select-tag"
                  className="inline-flex h-6 max-w-full items-center gap-1 rounded-sm bg-black/6 ps-2 pe-1 text-sm"
                >
                  <span className="truncate">{labelOf(selectedValue)}</span>
                  {!disabled && (
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label="close"
                      className="flex cursor-pointer items-center text-xs text-black/45 hover:text-black/85"
                      onMouseDown={event => event.stopPropagation()}
                      onClick={() => commit(selectedValues.filter(v => v !== selectedValue))}
                    >
                      <XIcon />
                    </button>
                  )}
                </span>
              ))}
            <div className={cn('relative flex min-w-[4px] items-center', isMultiple ? 'flex-auto' : 'flex-1')}>
              {showsLabel && (
                <span className="pointer-events-none absolute inset-0 flex items-center truncate">
                  {labelOf(selectedValues[0])}
                </span>
              )}
              {!!showsPlaceholder && !!placeholder && (
                <span className="pointer-events-none absolute inset-0 flex items-center truncate text-placeholder">
                  {placeholder}
                </span>
              )}
              <CommandPrimitive.Input
                {...ariaProps}
                ref={element => {
                  inputRef.current = element;
                  if (typeof ref === 'function') {
                    ref(element);
                  } else if (ref) {
                    ref.current = element;
                  }
                }}
                value={search}
                onValueChange={handleSearchChange}
                onKeyDown={handleKeyDown}
                onBlur={handleBlur}
                disabled={disabled}
                autoFocus={autoFocus}
                className={cn(
                  'h-6 w-full min-w-0 border-0 bg-transparent p-0 outline-none disabled:cursor-not-allowed',
                  isMultiple && 'ps-1'
                )}
              />
            </div>
            {!!suffixIcon && (
              <span className="pointer-events-none flex shrink-0 items-center text-placeholder">{suffixIcon}</span>
            )}
            {!!allowClear && selectedValues.length > 0 && !disabled && (
              <button
                type="button"
                tabIndex={-1}
                aria-label="close-circle"
                className="absolute end-[11px] top-1/2 flex -translate-y-1/2 cursor-pointer items-center bg-background text-placeholder opacity-0 group-hover/select:opacity-100 hover:text-black/45"
                onMouseDown={event => event.stopPropagation()}
                onClick={handleClear}
              >
                <CircleXFilledIcon />
              </button>
            )}
          </div>
        </PopoverPrimitive.Anchor>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            data-slot="select-content"
            // Radix makes a popover a dialog; the list is the popup here (the field names it in aria-controls)
            role="presentation"
            side={placement.startsWith('top') ? 'top' : 'bottom'}
            align={placement.endsWith('Right') ? 'end' : 'start'}
            sideOffset={4}
            // Escape closes only the list, as in antd, not a dialog around the select
            onEscapeKeyDown={event => event.stopPropagation()}
            onOpenAutoFocus={event => event.preventDefault()}
            onCloseAutoFocus={event => event.preventDefault()}
            onMouseDown={event => event.preventDefault()}
            onInteractOutside={event => {
              if (boxRef.current?.contains(event.target as Node)) {
                event.preventDefault();
              }
            }}
            // A closing list ignores the pointer, as in antd: a click on the field below it must not choose its options
            className={cn(
              'z-1050 max-h-64 overflow-y-auto rounded-xl bg-popover p-1 text-popover-foreground shadow-overlay outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:pointer-events-none data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95',
              popupMatchSelectWidth ? 'w-(--radix-popover-trigger-width)' : 'min-w-(--radix-popover-trigger-width)'
            )}
          >
            <CommandPrimitive.List>
              {!!showTagItem && (
                <CommandPrimitive.Item
                  value={toKey(search.trim())}
                  onSelect={() => addTags([search])}
                  className="relative flex w-full cursor-pointer items-center rounded-sm px-3 py-[3.8px] text-sm outline-hidden select-none data-selected:bg-item-hover"
                >
                  {search.trim()}
                </CommandPrimitive.Item>
              )}
              {visibleEntries.map(entry =>
                entry.kind === 'group' ? (
                  <CommandPrimitive.Group
                    key={entry.group.key ?? textOf(entry.group.label)}
                    heading={entry.group.label}
                    className="**:[[cmdk-group-heading]]:px-3 **:[[cmdk-group-heading]]:py-1 **:[[cmdk-group-heading]]:text-xs **:[[cmdk-group-heading]]:text-muted-foreground"
                  >
                    {entry.options.map(renderItem)}
                  </CommandPrimitive.Group>
                ) : (
                  renderItem(entry)
                )
              )}
              {!hasVisibleItems && (loading ? null : <NotFound content={notFoundContent} />)}
            </CommandPrimitive.List>
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    </CommandPrimitive>
  );
}

function Option(_props: SelectOption) {
  // Read by Select as data (optionsFromChildren); never rendered itself
  return null;
}

Select.Option = Option;
