import React from 'react';
import { Switch } from '../switch.tsx';
import PropTypes from 'prop-types';
import { CheckMarkIcon } from '../icons/icons.tsx';
import { useDateFormat } from '../locale-context.jsx';
import CloseIcon from '../icons/general/close-icon.jsx';

function UserAccountLockedStateEditor({ userAccountLockedOn = PropTypes.null, onAccountLockedOnChange }) {
  const { formatDate } = useDateFormat();

  const handleAccountLockedStateChange = isAccountLocked => {
    const accountLockedOn = isAccountLocked ? new Date().toISOString() : null;
    onAccountLockedOnChange(accountLockedOn);
  };

  return (
    <div className="UserAccountLockedStateEditor">
      <Switch
        size="small"
        checkedChildren={<CheckMarkIcon aria-label="check" />}
        unCheckedChildren={<CloseIcon />}
        checked={!!userAccountLockedOn}
        onChange={handleAccountLockedStateChange}
      />
      {!!userAccountLockedOn && (
        <div className="text-(length:--oma-font-size-xs) text-foreground-secondary">
          {formatDate(userAccountLockedOn)}
        </div>
      )}
    </div>
  );
}

UserAccountLockedStateEditor.propTypes = {
  userAccountLockedOn: PropTypes.string,
  onAccountLockedOnChange: PropTypes.func.isRequired
};

export default UserAccountLockedStateEditor;
