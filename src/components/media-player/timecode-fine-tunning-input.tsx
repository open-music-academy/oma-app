import { Input } from '../input.tsx';
import { Button } from '../ui/button.tsx';
import { useTranslation } from 'react-i18next';
import EditIcon from '../icons/general/edit-icon.jsx';
import SaveIcon from '../icons/general/save-icon.jsx';
import CloseIcon from '../icons/general/close-icon.jsx';
import React, { Fragment, useEffect, useState } from 'react';
import { formatMillisecondsAsDuration, tryConvertDurationToMilliseconds } from '../../utils/media-utils.js';
import type { ChangeEvent } from 'react';

const getDuration = (milliseconds: number) => {
  return formatMillisecondsAsDuration(milliseconds, { millisecondsLength: 3 });
};

// A time code with milliseconds that can be edited as text, within limits (all values in milliseconds)

type TimecodeFineTunningInputProps = {
  value: number;
  lowerLimit: number;
  upperLimit: number;
  disabled?: boolean;
  onValueChange: (milliseconds: number) => void;
};

function TimecodeFineTunningInput({
  value,
  lowerLimit,
  upperLimit,
  disabled = false,
  onValueChange
}: TimecodeFineTunningInputProps) {
  const { t } = useTranslation('timecodeFineTunningInput');

  const [isEditing, setIsEditing] = useState(false);
  const [isInvalid, setIsInvalid] = useState(false);
  const [valueAsDuration, setValueAsDuration] = useState('');

  useEffect(() => {
    setIsInvalid(false);
    setValueAsDuration(getDuration(value));
  }, [value]);

  const handleEditClick = () => {
    setIsEditing(true);
  };

  const handleCloseClick = () => {
    setIsEditing(false);
    setIsInvalid(false);
    setValueAsDuration(getDuration(value));
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const typedInDuration = event.target.value;

    setIsInvalid(false);
    setValueAsDuration(typedInDuration);
  };

  const handleSaveClick = () => {
    let milliseconds = tryConvertDurationToMilliseconds(valueAsDuration);
    if (milliseconds === null) {
      setIsInvalid(true);
      return;
    }

    if (milliseconds < lowerLimit) {
      milliseconds = lowerLimit;
    }
    if (milliseconds > upperLimit) {
      milliseconds = upperLimit;
    }

    setIsEditing(false);
    onValueChange(milliseconds);
    setValueAsDuration(getDuration(milliseconds));
  };

  return (
    <div className="grid grid-flow-col place-content-start items-center gap-control-wide">
      <div className="relative w-[120px]">
        {!isEditing && <div>{valueAsDuration}</div>}
        {!!isEditing && <Input value={valueAsDuration} onChange={handleInputChange} onPressEnter={handleSaveClick} />}
        {!!isInvalid && (
          <div className="absolute text-(length:--oma-font-size-xs) text-destructive">{t('invalidValue')}</div>
        )}
      </div>
      <div className="grid w-[70px] grid-flow-col gap-control">
        {!isEditing && (
          <Button variant="outline" disabled={disabled} aria-label="Edit time" onClick={handleEditClick} size="icon">
            <EditIcon />
          </Button>
        )}
        {!!isEditing && (
          <Fragment>
            <Button variant="outline" aria-label="Save time" onClick={handleSaveClick} size="icon">
              <SaveIcon />
            </Button>
            <Button variant="outline" aria-label="Cancel" onClick={handleCloseClick} size="icon">
              <CloseIcon />
            </Button>
          </Fragment>
        )}
      </div>
    </div>
  );
}

export default TimecodeFineTunningInput;
