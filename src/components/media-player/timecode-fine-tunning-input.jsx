import PropTypes from 'prop-types';
import { Input } from '../input.tsx';
import { Button } from '../ui/button.tsx';
import { useTranslation } from 'react-i18next';
import EditIcon from '../icons/general/edit-icon.jsx';
import SaveIcon from '../icons/general/save-icon.jsx';
import CloseIcon from '../icons/general/close-icon.jsx';
import React, { Fragment, useEffect, useState } from 'react';
import { formatMillisecondsAsDuration, tryConvertDurationToMilliseconds } from '../../utils/media-utils.js';

const getDuration = milliseconds => {
  return formatMillisecondsAsDuration(milliseconds, { millisecondsLength: 3 });
};

function TimecodeFineTunningInput({ value, lowerLimit, upperLimit, disabled = false, onValueChange }) {
  const { t } = useTranslation('timecodeFineTunningInput');

  const [isEditing, setIsEditing] = useState(false);
  const [isInvalid, setIsInvalid] = useState(false);
  const [valueAsDuration, setValueAsDuration] = useState(null);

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

  const handleInputChange = event => {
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
    <div className="TimecodeFineTunningInput">
      <div className="TimecodeFineTunningInput-value">
        {!isEditing && <div>{valueAsDuration}</div>}
        {!!isEditing && <Input value={valueAsDuration} onChange={handleInputChange} onPressEnter={handleSaveClick} />}
        {!!isInvalid && <div className="TimecodeFineTunningInput-valueInvalidMessage">{t('invalidValue')}</div>}
      </div>
      <div className="TimecodeFineTunningInput-controls">
        {!isEditing && (
          <Button variant="outline" disabled={disabled} onClick={handleEditClick} size="icon">
            <EditIcon />
          </Button>
        )}
        {!!isEditing && (
          <Fragment>
            <Button variant="outline" onClick={handleSaveClick} size="icon">
              <SaveIcon />
            </Button>
            <Button variant="outline" onClick={handleCloseClick} size="icon">
              <CloseIcon />
            </Button>
          </Fragment>
        )}
      </div>
    </div>
  );
}

TimecodeFineTunningInput.propTypes = {
  value: PropTypes.number.isRequired,
  lowerLimit: PropTypes.number.isRequired,
  upperLimit: PropTypes.number.isRequired,
  disabled: PropTypes.bool,
  onValueChange: PropTypes.func.isRequired
};

export default TimecodeFineTunningInput;
