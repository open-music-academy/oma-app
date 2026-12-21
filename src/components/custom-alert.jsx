import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { Alert as AntdAlert } from './alert.tsx';
import AlertIcon from './icons/general/alert-icon.jsx';
import WarningIcon from './icons/general/warning-icon.jsx';
import InformationIcon from './icons/general/information-icon.jsx';
import ConfirmationIcon from './icons/general/confirmation-icon.jsx';
import { noop } from '../utils/noop.ts';

export const ALERT_TYPE = {
  success: 'success',
  info: 'info',
  warning: 'warning',
  error: 'error'
};

const renderIcon = type => {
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

  return <Icon className="text-[1.5em] text-foreground!" />;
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
}) {
  const classes = classNames(
    'CustomAlert',
    `CustomAlert--${type}`,
    { 'CustomAlert--banner': !!banner },
    { [className]: !!className }
  );

  return (
    <AntdAlert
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

CustomAlert.propTypes = {
  afterClose: PropTypes.func,
  banner: PropTypes.bool,
  className: PropTypes.string,
  closable: PropTypes.bool,
  description: PropTypes.node,
  message: PropTypes.node.isRequired,
  onClose: PropTypes.func,
  type: PropTypes.oneOf(Object.values(ALERT_TYPE))
};

export default CustomAlert;
