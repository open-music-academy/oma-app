import React from 'react';
import { Tooltip } from './tooltip.tsx';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { InfoIcon } from './icons/icons.tsx';

function Info({ children = null, iconAfterContent = false, tooltip = null, className = '' }) {
  return (
    <span className={`Info ${className}`}>
      {!!iconAfterContent && children}
      {!!tooltip && (
        <Tooltip title={tooltip}>
          <InfoIcon
            aria-label="info-circle"
            className={classNames('Info-icon', 'Info-icon--help', { 'Info-icon--afterContent': iconAfterContent })}
          />
        </Tooltip>
      )}
      {!tooltip && <InfoIcon aria-label="info-circle" className="Info-icon" />}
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
