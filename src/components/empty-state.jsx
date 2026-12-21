import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { Result } from './result.tsx';
import { Button } from './ui/button.tsx';
import WarningIcon from './icons/general/warning-icon.jsx';
import InformationIcon from './icons/general/information-icon.jsx';
import ConfirmationIcon from './icons/general/confirmation-icon.jsx';

export const EMPTY_STATE_STATUS = {
  success: 'success',
  info: 'info',
  warning: 'warning',
  error: 'error'
};

function EmptyState({
  icon = null,
  title = null,
  subtitle = null,
  button = null,
  compact = false,
  status = EMPTY_STATE_STATUS.info
}) {
  const actions = [];

  if (button) {
    actions.push(
      <div key="button">
        <Button
          variant={button.isDefaultType ? 'outline' : 'default'}
          disabled={!!button.isDisabled}
          onClick={event => button.onClick(event)}
        >
          {button.icon || null}
          {button.text}
        </Button>
        {!!button.subtext && <div className="mt-[5px] text-(length:--oma-font-size-sm)">{button.subtext}</div>}
      </div>
    );
  }

  let defaultIcon;

  if (!icon) {
    switch (status) {
      case EMPTY_STATE_STATUS.success:
        defaultIcon = <ConfirmationIcon />;
        break;
      case EMPTY_STATE_STATUS.warning:
        defaultIcon = <WarningIcon />;
        break;
      case EMPTY_STATE_STATUS.error:
        defaultIcon = <WarningIcon />;
        break;
      case EMPTY_STATE_STATUS.info:
      default:
        defaultIcon = <InformationIcon />;
        break;
    }
  }

  return (
    <div
      className={classNames(
        'EmptyState [&_[data-slot=result-subtitle]]:mx-auto [&_[data-slot=result-subtitle]]:my-0 [&_[data-slot=result-subtitle]]:max-w-[400px] [&_[data-slot=result-subtitle]]:pt-content [&_[data-slot=result-subtitle]]:text-(length:--oma-font-size-sm)! [&_[data-slot=result-subtitle]]:text-foreground-secondary!',
        { 'EmptyState--compact': compact }
      )}
    >
      <Result
        icon={icon || defaultIcon}
        title={title}
        status={status}
        subTitle={subtitle}
        extra={actions}
        className={classNames({ 'p-0!': compact })}
      />
    </div>
  );
}

EmptyState.propTypes = {
  icon: PropTypes.node,
  title: PropTypes.string,
  subtitle: PropTypes.node,
  button: PropTypes.shape({
    icon: PropTypes.node,
    text: PropTypes.node.isRequired,
    subtext: PropTypes.node,
    isDisabled: PropTypes.bool,
    isDefaultType: PropTypes.bool,
    onClick: PropTypes.func.isRequired
  }),
  compact: PropTypes.bool,
  status: PropTypes.oneOf(Object.values(EMPTY_STATE_STATUS))
};

export default EmptyState;
