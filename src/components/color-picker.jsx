import React from 'react';
import { Popover } from 'antd';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import ColorSwatches from './color-swatches.tsx';
import { DEFAULT_COLOR_PICKER_WIDTH, DEFAULT_COLOR_SWATCHES } from '../domain/constants.js';

function ColorPicker({ color, colors, onChange, placement, width, inline }) {
  const picker = <ColorSwatches width={width} colors={colors} color={color} onChange={onChange} />;

  const pickerClasses = classNames({
    'ColorPicker': true,
    'ColorPicker--inline': inline
  });

  const currentColorClasses = classNames({
    'ColorPicker-currentColor': true,
    'ColorPicker-currentColor--inline': inline
  });

  return (
    <div className={pickerClasses}>
      <Popover content={picker} placement={placement}>
        <div className={currentColorClasses} style={{ backgroundColor: color }} />
      </Popover>
    </div>
  );
}

ColorPicker.propTypes = {
  color: PropTypes.string,
  colors: PropTypes.arrayOf(PropTypes.arrayOf(PropTypes.string.isRequired).isRequired),
  inline: PropTypes.bool,
  onChange: PropTypes.func,
  placement: PropTypes.oneOf(['bottomLeft', 'bottomCenter', 'bottomRight', 'topLeft', 'topCenter', 'topRight']),
  width: PropTypes.number
};

ColorPicker.defaultProps = {
  color: null,
  colors: DEFAULT_COLOR_SWATCHES,
  inline: false,
  onChange: () => {},
  placement: 'bottomLeft',
  width: DEFAULT_COLOR_PICKER_WIDTH
};

export default ColorPicker;
