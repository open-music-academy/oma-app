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
  return (
    <span className="ActionButtonGroup grid auto-cols-max grid-flow-col items-center gap-control">{children}</span>
  );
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
  const classes = classNames(
    {
      'ActionButton': true,
      'ActionButton--default': intent === ACTION_BUTTON_INTENT.default,
      'ActionButton--info': intent === ACTION_BUTTON_INTENT.info,
      'ActionButton--success': intent === ACTION_BUTTON_INTENT.success,
      'ActionButton--warning': intent === ACTION_BUTTON_INTENT.warning,
      'ActionButton--error': intent === ACTION_BUTTON_INTENT.error,
      'ActionButton--disabled': !!disabled
    },
    'inline-flex items-center justify-center hovered:rounded-md active:rounded-md',
    overlay
      ? 'size-[calc(var(--oma-control-height-sm)-2px)] rounded-md bg-white opacity-90 [box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-border)]'
      : 'size-(--oma-control-height-sm)',
    disabled
      ? 'hovered:bg-transparent hovered:[box-shadow:none] active:bg-transparent active:[box-shadow:none]'
      : 'hovered:bg-white hovered:[box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-border-dark)] active:bg-white active:[box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-border-dark)]'
  );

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
