import { cn } from 'cn';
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

// A 60 px volume slider (0 to 1), horizontal or vertical, with a button that mutes and restores the volume, the value
// as a label instead of a tooltip, and a warning that iOS ignores the volume. The class MediaVolumeSlider is what the
// playback e2e tests find it by.

type Orientation = (typeof ORIENTATION)[keyof typeof ORIENTATION];

type MediaVolumeSliderProps = {
  value: number;
  orientation?: Orientation;
  useButton?: boolean;
  useValueLabel?: boolean;
  disabled?: boolean;
  showIOSWarning?: boolean;
  onChange: (value: number) => void;
};

function MediaVolumeSlider({
  value,
  orientation = ORIENTATION.horizontal,
  useButton = true,
  useValueLabel = false,
  disabled = false,
  showIOSWarning = false,
  onChange
}: MediaVolumeSliderProps) {
  const { t } = useTranslation('mediaVolumeSlider');
  const percentageFormatter: (value: number) => string = usePercentageFormat();
  const [lastValueBeforeMuting, setLastValueBeforeMuting] = useState(value);
  const isVertical = orientation === ORIENTATION.vertical;

  useEffect(() => {
    if (value > 0) {
      setLastValueBeforeMuting(value);
    }
  }, [value]);

  const handleVolumeButtonClick = () => {
    onChange(value ? 0 : lastValueBeforeMuting);
  };

  const handleSliderChange = (newValue: number | number[]) => {
    onChange(newValue as number);
  };

  return (
    <div className={cn('MediaVolumeSlider flex items-center', isVertical ? 'flex-col-reverse' : 'flex-row')}>
      {!!useButton && (
        <Button variant="link" disabled={disabled} onClick={handleVolumeButtonClick} size="icon">
          {value === 0 ? <MuteIcon /> : <VolumeIcon />}
        </Button>
      )}
      <Slider
        className={isVertical ? 'h-[60px]' : 'w-[60px]'}
        min={0}
        max={1}
        step={0.01}
        value={value}
        disabled={disabled}
        enlargeOnTouch
        onChange={handleSliderChange}
        vertical={isVertical}
        tooltip={disabled || useValueLabel ? { open: false } : { formatter: percentageFormatter }}
      />
      {!!useValueLabel && <div className="flex w-[50px] justify-end">{percentageFormatter(value)}</div>}
      {!!showIOSWarning && (
        <Tooltip title={t('iOSWarning')}>
          <WarningIcon className="ml-2.5 text-warning-dark" />
        </Tooltip>
      )}
    </div>
  );
}

export default MediaVolumeSlider;
