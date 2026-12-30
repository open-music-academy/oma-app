import React from 'react';
import { Switch } from '../switch.tsx';
import { IconCheck } from '../icons/icons.tsx';
import { useDateFormat } from '../locale-context.tsx';
import CloseIcon from '../icons/general/close-icon.tsx';

type UserAccountLockedStateEditorProps = {
  userAccountLockedOn?: string | null;
  onAccountLockedOnChange: (accountLockedOn: string | null) => unknown;
};

function UserAccountLockedStateEditor({
  userAccountLockedOn,
  onAccountLockedOnChange
}: UserAccountLockedStateEditorProps) {
  const { formatDate } = useDateFormat();

  const handleAccountLockedStateChange = (isAccountLocked: boolean) => {
    const accountLockedOn = isAccountLocked ? new Date().toISOString() : null;
    onAccountLockedOnChange(accountLockedOn);
  };

  return (
    <div className="UserAccountLockedStateEditor">
      <Switch
        size="small"
        checkedChildren={<IconCheck />}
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

export default UserAccountLockedStateEditor;
