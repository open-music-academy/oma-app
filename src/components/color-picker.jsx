import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { useTranslation } from 'react-i18next';
import { HexColorInput, HexColorPicker } from 'react-colorful';
import { Popover } from './popover.tsx';
import ColorSwatches from './color-swatches.tsx';
import { DEFAULT_COLOR_PICKER_WIDTH, DEFAULT_COLOR_SWATCHES } from '../domain/constants.js';
import { noop } from '../utils/noop.ts';

// The custom color area of the free color mode (react-colorful, Phase 5, step 13, D-067)
const CUSTOM_COLOR_AREA_HEIGHT = 150;

// The class names of the own Input (D-060), for the hexadecimal field of the free color mode
const HEX_INPUT_CLASS_NAME =
  'h-8 w-28 min-w-0 rounded-md border border-input bg-background px-[11px] py-1 text-sm text-foreground uppercase transition-all outline-none not-disabled:hover:border-primary-hover focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary-outline';

/*
 * A color field that opens OMA's swatch palette on click. With allowCustomColor (free color mode, only where any color
 * is allowed), the panel also offers a color area with a hue slider and a hexadecimal field below the swatches. The
 * panel opened on hover in the old app (antd's default); both modes now open on click, which also works on touch
 * screens and cannot close the panel while the pointer drags in the area (Phase 5a fixes). The colors are "#rrggbb".
 */
function ColorPicker({
  color = null,
  colors = DEFAULT_COLOR_SWATCHES,
  onChange = noop,
  placement = 'bottomLeft',
  width = DEFAULT_COLOR_PICKER_WIDTH,
  inline = false,
  allowCustomColor = false,
  'aria-label': ariaLabel = null
}) {
  const { t } = useTranslation('colorPicker');

  const swatches = <ColorSwatches width={width} colors={colors} color={color} onChange={onChange} />;

  const picker = allowCustomColor ? (
    <div className="flex flex-col gap-3" style={{ width }}>
      {swatches}
      <div className="flex flex-col gap-2">
        <span>{t('customColor')}</span>
        <HexColorPicker
          color={color || '#000000'}
          style={{ width: '100%', height: CUSTOM_COLOR_AREA_HEIGHT }}
          onChange={onChange}
        />
        <HexColorInput
          prefixed
          color={color || ''}
          aria-label={t('hexValue')}
          className={HEX_INPUT_CLASS_NAME}
          onChange={onChange}
        />
      </div>
    </div>
  ) : (
    swatches
  );

  const pickerClasses = classNames('ColorPicker', inline ? 'inline-block align-middle' : 'block');

  const currentColorClasses = classNames(
    'ColorPicker-currentColor box-border block cursor-pointer border border-border p-0 [transition:all_300ms_ease] hovered:border-primary',
    inline ? 'h-[24px] w-[48px] rounded-[3px]' : 'h-[30px] w-[72px] rounded-[4px]'
  );

  return (
    <div className={pickerClasses}>
      <Popover content={picker} placement={placement} trigger="click" contentClassName="max-w-none">
        <button
          type="button"
          aria-label={ariaLabel ?? undefined}
          className={currentColorClasses}
          style={{ backgroundColor: color }}
        />
      </Popover>
    </div>
  );
}

ColorPicker.propTypes = {
  allowCustomColor: PropTypes.bool,
  'aria-label': PropTypes.string,
  color: PropTypes.string,
  colors: PropTypes.arrayOf(PropTypes.arrayOf(PropTypes.string.isRequired).isRequired),
  inline: PropTypes.bool,
  onChange: PropTypes.func,
  placement: PropTypes.oneOf(['bottomLeft', 'bottomCenter', 'bottomRight', 'topLeft', 'topCenter', 'topRight']),
  width: PropTypes.number
};

export default ColorPicker;
