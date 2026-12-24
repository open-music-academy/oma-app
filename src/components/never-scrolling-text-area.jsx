import { Input } from './input.tsx';
import PropTypes from 'prop-types';
import { cn } from 'cn';
import React from 'react';
import DebouncedInput from './debounced-input.jsx';
import { HORIZONTAL_ALIGNMENT, VERTICAL_ALIGNMENT } from '../domain/constants.js';
import { inputCountClassName } from './utility-classes.ts';
import { useFormItem } from './form-item-context.ts';

const { TextArea } = Input;

const selectSiblingTextarea = (element, selectStart) => {
  const textarea = element.parentNode.querySelector('textarea');
  if (textarea) {
    const position = selectStart ? 0 : textarea.value.length;
    textarea.focus();
    textarea.setSelectionRange(position, position);
  }
};

const handleTopContainerClick = event => {
  return event.target === event.currentTarget && selectSiblingTextarea(event.target, true);
};

const handleBottomContainerClick = event => {
  return event.target === event.currentTarget && selectSiblingTextarea(event.target, false);
};

const DEFAULT_NEVER_SCROLLING_TEXT_AREA_DEBOUNCED_API_REF = { current: null };

function NeverScrollingTextArea({
  className = null,
  disabled = false,
  embeddable = false,
  debounced = false,
  debouncedApiRef = DEFAULT_NEVER_SCROLLING_TEXT_AREA_DEBOUNCED_API_REF,
  horizontalAlignment = HORIZONTAL_ALIGNMENT.left,
  minRows = 3,
  verticalAlignment = VERTICAL_ALIGNMENT.top,
  ...textAreaProps
}) {
  // The own form marks an invalid control (Phase 5, step 10), and an item with status "error" tells the controls in it;
  // antd's form context did both before. The inner text area has no border of its own here, so the box shows it
  const formItem = useFormItem();
  const ariaInvalid = textAreaProps['aria-invalid'];
  const hasError =
    ariaInvalid === true || ariaInvalid === 'true' || (ariaInvalid === undefined && formItem?.status === 'error');
  const componentClasses = cn(
    'NeverScrollingTextArea relative grid grid-flow-row rounded-md border border-solid bg-white [transition:border-color_0.3s,box-shadow_0.3s]',
    {
      'grid-rows-[0_auto_1fr]': verticalAlignment === VERTICAL_ALIGNMENT.top,
      'grid-rows-[1fr_auto_1fr]': verticalAlignment === VERTICAL_ALIGNMENT.middle,
      'grid-rows-[1fr_auto_0]': verticalAlignment === VERTICAL_ALIGNMENT.bottom,
      'NeverScrollingTextArea--horizontalAlignmentLeft': horizontalAlignment === HORIZONTAL_ALIGNMENT.left,
      'NeverScrollingTextArea--horizontalAlignmentCenter': horizontalAlignment === HORIZONTAL_ALIGNMENT.center,
      'NeverScrollingTextArea--horizontalAlignmentRight': horizontalAlignment === HORIZONTAL_ALIGNMENT.right,
      '[border:none] [box-shadow:none] [outline:none] bg-inherit': embeddable
    },
    disabled && 'cursor-not-allowed border-border-light [outline:none]',
    !disabled && 'cursor-text [outline:0]',
    !disabled
      && !embeddable
      && !hasError
      && 'border-border hovered:border-primary focus-within:border-primary focus-within:[box-shadow:0_0_0_var(--oma-outline-width)_color-mix(in_srgb,var(--oma-primary)_20%,transparent)]',
    !disabled
      && !embeddable
      && hasError
      && 'border-destructive focus-within:[box-shadow:0_0_0_var(--oma-outline-width)_color-mix(in_srgb,var(--oma-error)_20%,transparent)]',
    className
  );

  const renderCount = () =>
    !!textAreaProps.maxLength && (
      <div className={inputCountClassName}>
        {(textAreaProps.value || '').length} / {textAreaProps.maxLength}
      </div>
    );

  return (
    <div className={componentClasses}>
      <div onClick={disabled ? null : handleTopContainerClick} />
      {!debounced && <TextArea {...textAreaProps} autoSize={{ minRows }} disabled={disabled} />}
      {!!debounced && (
        <DebouncedInput
          apiRef={debouncedApiRef}
          {...textAreaProps}
          autoSize={{ minRows }}
          disabled={disabled}
          elementType={TextArea}
        />
      )}
      <div onClick={disabled ? null : handleBottomContainerClick} />
      {renderCount()}
    </div>
  );
}

NeverScrollingTextArea.propTypes = {
  className: PropTypes.string,
  disabled: PropTypes.bool,
  embeddable: PropTypes.bool,
  debounced: PropTypes.bool,
  debouncedApiRef: PropTypes.object,
  horizontalAlignment: PropTypes.oneOf(Object.values(HORIZONTAL_ALIGNMENT)),
  minRows: PropTypes.number,
  verticalAlignment: PropTypes.oneOf(Object.values(VERTICAL_ALIGNMENT))
};

export default NeverScrollingTextArea;
