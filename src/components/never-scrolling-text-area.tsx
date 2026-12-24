import { cn } from 'cn';
import React from 'react';
import type { MouseEvent, RefObject } from 'react';
import { Input } from './input.tsx';
import type { TextAreaProps } from './input.tsx';
import DebouncedInput from './debounced-input.tsx';
import type { DebouncedInputApi } from './debounced-input.tsx';
import { HORIZONTAL_ALIGNMENT, VERTICAL_ALIGNMENT } from '../domain/constants.js';
import { inputCountClassName } from './utility-classes.ts';
import { useFormItem } from './form-item-context.ts';

// A text area that grows with its content instead of scrolling, inside a box that draws the border (also around the
// empty space above or below the text area when it is aligned in a taller box); a click on that space puts the
// cursor at the start or the end of the text. `embeddable` leaves out the box's border (inside a table cell, for
// example).

const { TextArea } = Input;

type HorizontalAlignment = (typeof HORIZONTAL_ALIGNMENT)[keyof typeof HORIZONTAL_ALIGNMENT];
type VerticalAlignment = (typeof VERTICAL_ALIGNMENT)[keyof typeof VERTICAL_ALIGNMENT];

type NeverScrollingTextAreaProps = Omit<TextAreaProps, 'autoSize' | 'variant' | 'value' | 'onChange'> & {
  value?: string;
  onChange?: TextAreaProps['onChange'];
  embeddable?: boolean;
  debounced?: boolean;
  debouncedApiRef?: RefObject<DebouncedInputApi | null>;
  horizontalAlignment?: HorizontalAlignment;
  verticalAlignment?: VerticalAlignment;
  minRows?: number;
};

const ROWS = {
  [VERTICAL_ALIGNMENT.top]: 'grid-rows-[0_auto_1fr]',
  [VERTICAL_ALIGNMENT.middle]: 'grid-rows-[1fr_auto_1fr]',
  [VERTICAL_ALIGNMENT.bottom]: 'grid-rows-[1fr_auto_0]'
};

const TEXT_ALIGNMENT = {
  [HORIZONTAL_ALIGNMENT.left]: 'text-left',
  [HORIZONTAL_ALIGNMENT.center]: 'text-center',
  [HORIZONTAL_ALIGNMENT.right]: 'text-right'
};

function selectSiblingTextarea(element: HTMLElement, selectStart: boolean) {
  const textarea = element.parentNode?.querySelector('textarea');
  if (textarea) {
    const position = selectStart ? 0 : textarea.value.length;
    textarea.focus();
    textarea.setSelectionRange(position, position);
  }
}

function handleTopContainerClick(event: MouseEvent<HTMLDivElement>) {
  if (event.target === event.currentTarget) {
    selectSiblingTextarea(event.currentTarget, true);
  }
}

function handleBottomContainerClick(event: MouseEvent<HTMLDivElement>) {
  if (event.target === event.currentTarget) {
    selectSiblingTextarea(event.currentTarget, false);
  }
}

const DEFAULT_DEBOUNCED_API_REF: RefObject<DebouncedInputApi | null> = { current: null };

function NeverScrollingTextArea({
  className,
  disabled = false,
  embeddable = false,
  debounced = false,
  debouncedApiRef = DEFAULT_DEBOUNCED_API_REF,
  horizontalAlignment = HORIZONTAL_ALIGNMENT.left,
  minRows = 3,
  verticalAlignment = VERTICAL_ALIGNMENT.top,
  ...textAreaProps
}: NeverScrollingTextAreaProps) {
  // The own form marks an invalid control (Phase 5, step 10), and an item with status "error" tells the controls in it;
  // antd's form context did both before. The inner text area has no border of its own here, so the box shows it
  const formItem = useFormItem();
  const ariaInvalid = textAreaProps['aria-invalid'];
  const hasError =
    ariaInvalid === true || ariaInvalid === 'true' || (ariaInvalid === undefined && formItem?.status === 'error');

  const isOutlined = !disabled && !embeddable;
  const componentClasses = cn(
    'relative grid grid-flow-row rounded-md border border-solid bg-white [transition:border-color_0.3s,box-shadow_0.3s]',
    ROWS[verticalAlignment],
    embeddable && '[border:none] [box-shadow:none] [outline:none] bg-inherit',
    disabled && 'cursor-not-allowed border-border-light [outline:none]',
    !disabled && 'cursor-text [outline:0]',
    isOutlined
      && !hasError
      && 'border-border hovered:border-primary focus-within:border-primary focus-within:[box-shadow:0_0_0_var(--oma-outline-width)_color-mix(in_srgb,var(--oma-primary)_20%,transparent)]',
    isOutlined
      && hasError
      && 'border-destructive focus-within:[box-shadow:0_0_0_var(--oma-outline-width)_color-mix(in_srgb,var(--oma-error)_20%,transparent)]',
    className
  );

  const textAreaClassName = cn('bg-inherit', TEXT_ALIGNMENT[horizontalAlignment]);

  const renderCount = () =>
    !!textAreaProps.maxLength && (
      <div className={inputCountClassName}>
        {(textAreaProps.value || '').length} / {textAreaProps.maxLength}
      </div>
    );

  return (
    <div className={componentClasses}>
      <div onClick={disabled ? undefined : handleTopContainerClick} />
      {!debounced && (
        <TextArea
          {...textAreaProps}
          variant="borderless"
          className={textAreaClassName}
          autoSize={{ minRows }}
          disabled={disabled}
        />
      )}
      {!!debounced && (
        <DebouncedInput
          apiRef={debouncedApiRef}
          {...(textAreaProps as object)}
          variant="borderless"
          className={textAreaClassName}
          autoSize={{ minRows }}
          disabled={disabled}
          elementType={TextArea}
        />
      )}
      <div onClick={disabled ? undefined : handleBottomContainerClick} />
      {renderCount()}
    </div>
  );
}

export default NeverScrollingTextArea;
