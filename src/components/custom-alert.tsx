import React from 'react';
import { cn } from 'cn';
import type { ReactNode } from 'react';
import { Alert } from './alert.tsx';
import type { AlertType } from './alert.tsx';
import AlertIcon from './icons/general/alert-icon.jsx';
import WarningIcon from './icons/general/warning-icon.jsx';
import InformationIcon from './icons/general/information-icon.jsx';
import ConfirmationIcon from './icons/general/confirmation-icon.jsx';
import { noop } from '../utils/noop.ts';

// An alert in the banner colors, with the application's own icons, without a border; one right after another keeps a
// small gap. `banner` spans the width without rounded corners (the announcements at the top of a page).

export const ALERT_TYPE = {
  success: 'success',
  info: 'info',
  warning: 'warning',
  error: 'error'
} as const;

const TYPE_CLASSES: Record<AlertType, string> = {
  success: 'border-(--oma-banner-green-border) bg-(--oma-banner-green)',
  info: 'border-(--oma-banner-blue-border) bg-(--oma-banner-blue)',
  warning: 'border-(--oma-banner-orange-border) bg-(--oma-banner-orange)',
  error: 'border-(--oma-banner-red-border) bg-(--oma-banner-red)'
};

const renderIcon = (type: AlertType) => {
  let Icon;
  switch (type) {
    case ALERT_TYPE.success:
      Icon = ConfirmationIcon;
      break;
    case ALERT_TYPE.warning:
      Icon = WarningIcon;
      break;
    case ALERT_TYPE.error:
      Icon = AlertIcon;
      break;
    case ALERT_TYPE.info:
    default:
      Icon = InformationIcon;
      break;
  }

  return <Icon className="text-[1.5em] text-foreground" />;
};

type CustomAlertProps = {
  className?: string | null;
  message: ReactNode;
  description?: ReactNode;
  type?: AlertType;
  closable?: boolean;
  banner?: boolean;
  onClose?: () => void;
  afterClose?: () => void;
};

function CustomAlert({
  className = null,
  message,
  description = null,
  type = ALERT_TYPE.info,
  closable = false,
  banner = false,
  onClose = noop,
  afterClose = noop
}: CustomAlertProps) {
  const classes = cn(
    'min-h-[50px] border-0 p-(--oma-content-padding) has-data-[slot=alert-description]:p-(--oma-content-padding) [&+&]:mt-[12px]',
    banner ? 'rounded-none' : 'rounded-md',
    TYPE_CLASSES[type],
    className
  );

  return (
    <Alert
      className={classes}
      message={message}
      description={description}
      closable={closable}
      onClose={onClose}
      afterClose={afterClose}
      banner={banner}
      icon={renderIcon(type)}
      showIcon
    />
  );
}

export default CustomAlert;
