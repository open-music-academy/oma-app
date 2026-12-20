import React from 'react';
import { Tooltip } from './tooltip.tsx';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { noop } from '../utils/noop.ts';

export const ACTION_BUTTON_INTENT = {
  default: 'default',
  info: 'info',
  success: 'success',
  warning: 'warning',
  error: 'error'
};

export function ActionButtonGroup({ children = null }) {
  return <span className="ActionButtonGroup">{children}</span>;
}

ActionButtonGroup.propTypes = {
  children: PropTypes.node
};

function ActionButton({
  title = '',
  icon = null,
  onClick = noop,
  intent = ACTION_BUTTON_INTENT.default,
  overlay = false,
  disabled = false
}) {
  const classes = classNames({
    'ActionButton': true,
    'ActionButton--default': intent === ACTION_BUTTON_INTENT.default,
    'ActionButton--info': intent === ACTION_BUTTON_INTENT.info,
    'ActionButton--success': intent === ACTION_BUTTON_INTENT.success,
    'ActionButton--warning': intent === ACTION_BUTTON_INTENT.warning,
    'ActionButton--error': intent === ACTION_BUTTON_INTENT.error,
    'ActionButton--disabled': !!disabled,
    'ActionButton--overlay': overlay
  });

  const handleClick = event => {
    if (!disabled) {
      onClick(event);
    }
  };

  return (
    <Tooltip title={title}>
      <a className={classes} onClick={handleClick}>
        {icon}
      </a>
    </Tooltip>
  );
}

ActionButton.propTypes = {
  disabled: PropTypes.bool,
  icon: PropTypes.node,
  intent: PropTypes.oneOf(Object.values(ACTION_BUTTON_INTENT)),
  onClick: PropTypes.func,
  overlay: PropTypes.bool,
  title: PropTypes.string
};

export default ActionButton;
