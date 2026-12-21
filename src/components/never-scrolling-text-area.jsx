import { Input } from './input.tsx';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import React from 'react';
import DebouncedInput from './debounced-input.jsx';
import { HORIZONTAL_ALIGNMENT, VERTICAL_ALIGNMENT } from '../domain/constants.js';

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
  const componentClasses = classNames(
    'NeverScrollingTextArea',
    {
      'NeverScrollingTextArea--verticalAlignmentTop': verticalAlignment === VERTICAL_ALIGNMENT.top,
      'NeverScrollingTextArea--verticalAlignmentMiddle': verticalAlignment === VERTICAL_ALIGNMENT.middle,
      'NeverScrollingTextArea--verticalAlignmentBottom': verticalAlignment === VERTICAL_ALIGNMENT.bottom,
      'NeverScrollingTextArea--horizontalAlignmentLeft': horizontalAlignment === HORIZONTAL_ALIGNMENT.left,
      'NeverScrollingTextArea--horizontalAlignmentCenter': horizontalAlignment === HORIZONTAL_ALIGNMENT.center,
      'NeverScrollingTextArea--horizontalAlignmentRight': horizontalAlignment === HORIZONTAL_ALIGNMENT.right,
      'NeverScrollingTextArea--embeddable': embeddable,
      'is-disabled': disabled,
      // The own form marks an invalid control (Phase 5, step 10); antd's form context did before
      'has-error': textAreaProps['aria-invalid'] === true || textAreaProps['aria-invalid'] === 'true'
    },
    className
  );

  const renderCount = () =>
    !!textAreaProps.maxLength && (
      <div className="u-input-count">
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
