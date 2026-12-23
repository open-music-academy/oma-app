import React from 'react';
import { Tooltip } from './tooltip.tsx';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { IconInfoCircle } from './icons/icons.tsx';

function Info({ children = null, iconAfterContent = false, tooltip = null, className = '' }) {
  return (
    <span className={`Info relative ${className}`}>
      {!!iconAfterContent && children}
      {!!tooltip && (
        <Tooltip title={tooltip}>
          <IconInfoCircle
            aria-label="info-circle"
            className={classNames(
              'text-secondary-dark! cursor-help!',
              iconAfterContent
                ? 'mx-control my-0'
                : 'absolute inset-y-0 left-[calc(-1*(var(--oma-font-size)+5px))] my-auto'
            )}
          />
        </Tooltip>
      )}
      {!tooltip && (
        <IconInfoCircle
          aria-label="info-circle"
          className="absolute inset-y-0 left-[calc(-1*(var(--oma-font-size)+5px))] my-auto text-secondary-dark!"
        />
      )}
      {!iconAfterContent && children}
    </span>
  );
}

Info.propTypes = {
  className: PropTypes.string,
  children: PropTypes.node,
  iconAfterContent: PropTypes.bool,
  tooltip: PropTypes.node
};

export default Info;
