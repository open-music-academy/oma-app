import PropTypes from 'prop-types';
import { Slider } from '../slider.tsx';
import { Tooltip } from '../tooltip.tsx';
import { Button } from '../ui/button.tsx';
import { useTranslation } from 'react-i18next';
import React, { useEffect, useState } from 'react';
import { ORIENTATION } from '../../domain/constants.js';
import MuteIcon from '../icons/media-player/mute-icon.jsx';
import WarningIcon from '../icons/general/warning-icon.jsx';
import { usePercentageFormat } from '../locale-context.jsx';
import VolumeIcon from '../icons/media-player/volume-icon.jsx';

function MediaVolumeSlider({
  value,
  orientation = ORIENTATION.horizontal,
  useButton = true,
  useValueLabel = false,
  disabled = false,
  showIOSWarning = false,
  onChange
}) {
  const { t } = useTranslation('mediaVolumeSlider');
  const percentageFormatter = usePercentageFormat();
  const [lastValueBeforeMuting, setLastValueBeforeMuting] = useState(value);

  useEffect(() => {
    if (value > 0) {
      setLastValueBeforeMuting(value);
    }
  }, [value]);

  const handleVolumeButtonClick = () => {
    onChange(value ? 0 : lastValueBeforeMuting);
  };

  const handleSliderChange = newValue => {
    onChange(newValue);
  };

  return (
    <div
      className={`MediaVolumeSlider flex items-center ${orientation === ORIENTATION.vertical ? 'flex-col-reverse' : 'flex-row'}`}
    >
      {!!useButton && (
        <Button variant="link" disabled={disabled} onClick={handleVolumeButtonClick} size="icon">
          {value === 0 ? <MuteIcon /> : <VolumeIcon />}
        </Button>
      )}
      <Slider
        className={`MediaVolumeSlider-slider MediaVolumeSlider-slider--${orientation}`}
        min={0}
        max={1}
        step={0.01}
        value={value}
        disabled={disabled}
        onChange={handleSliderChange}
        vertical={orientation === ORIENTATION.vertical}
        tooltip={disabled || useValueLabel ? { open: false } : { formatter: percentageFormatter }}
      />
      {!!useValueLabel && <div className="flex w-[50px] justify-end">{percentageFormatter(value)}</div>}
      {!!showIOSWarning && (
        <Tooltip title={t('iOSWarning')}>
          <WarningIcon className="ml-2.5 text-warning-dark!" />
        </Tooltip>
      )}
    </div>
  );
}

MediaVolumeSlider.propTypes = {
  value: PropTypes.number.isRequired,
  orientation: PropTypes.oneOf(Object.values(ORIENTATION)),
  useButton: PropTypes.bool,
  useValueLabel: PropTypes.bool,
  disabled: PropTypes.bool,
  showIOSWarning: PropTypes.bool,
  onChange: PropTypes.func.isRequired
};

export default MediaVolumeSlider;
