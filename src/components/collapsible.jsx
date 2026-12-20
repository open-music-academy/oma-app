import PropTypes from 'prop-types';
import classNames from 'classnames';
import { ChevronRightIcon } from './icons/icons.tsx';
import React, { Fragment, useState } from 'react';

export const COLLAPSIBLE_COLOR = {
  green: 'green',
  blue: 'blue',
  orange: 'orange',
  red: 'red'
};

export default function Collapsible({
  title = null,
  icon = null,
  color = null,
  width = 100,
  children = null,
  isCollapsible = true,
  isCollapsed = true,
  customColorSchemeClassName = ''
}) {
  const [isExpanded, setIsExpanded] = useState((isCollapsible && !isCollapsed) || !isCollapsed);

  const handleHeaderClick = () => {
    setIsExpanded(!isExpanded);
  };

  const renderIcon = ({ standalone }) => {
    if (!icon) {
      return null;
    }

    const iconClasses = classNames('Collapsible-icon', { 'Collapsible-icon--standalone': standalone });

    return <div className={iconClasses}>{icon}</div>;
  };

  const renderContent = ({ standalone }) => {
    const contentClasses = classNames(
      'Collapsible-content',
      { 'Collapsible-content--standalone': standalone },
      { 'Collapsible-content--green': color === COLLAPSIBLE_COLOR.green },
      { 'Collapsible-content--blue': color === COLLAPSIBLE_COLOR.blue },
      { 'Collapsible-content--orange': color === COLLAPSIBLE_COLOR.orange },
      { 'Collapsible-content--red': color === COLLAPSIBLE_COLOR.red },
      standalone ? customColorSchemeClassName : null
    );

    return (
      <div className={contentClasses}>
        {!!standalone && renderIcon({ standalone: true })}
        {children}
      </div>
    );
  };

  const headerClasses = classNames(
    'Collapsible-header',
    { 'Collapsible-header--green': color === COLLAPSIBLE_COLOR.green },
    { 'Collapsible-header--blue': color === COLLAPSIBLE_COLOR.blue },
    { 'Collapsible-header--orange': color === COLLAPSIBLE_COLOR.orange },
    { 'Collapsible-header--red': color === COLLAPSIBLE_COLOR.red },
    { 'is-above-content': isExpanded || (!isCollapsible && title) },
    customColorSchemeClassName
  );

  return (
    <div className={`Collapsible u-width-${width}`}>
      {!isCollapsible && !title && renderContent({ standalone: true })}

      {!isCollapsible && !!title && (
        <Fragment>
          <div className={headerClasses}>
            {renderIcon({ standalone: false })}
            {title}
          </div>
          {renderContent({ standalone: false })}
        </Fragment>
      )}

      {!!isCollapsible && (
        <Fragment>
          <a className={headerClasses} onClick={handleHeaderClick}>
            {renderIcon({ standalone: false })}
            {title}
            <ChevronRightIcon
              aria-label="right"
              className={classNames('Collapsible-headerArrow', { 'is-rotated-downwards': isExpanded })}
            />
          </a>
          {!!isExpanded && renderContent({ standalone: false })}
        </Fragment>
      )}
    </div>
  );
}

Collapsible.propTypes = {
  children: PropTypes.node,
  customColorSchemeClassName: PropTypes.string,
  color: PropTypes.oneOf(Object.values(COLLAPSIBLE_COLOR)),
  icon: PropTypes.node,
  isCollapsed: PropTypes.bool,
  isCollapsible: PropTypes.bool,
  title: PropTypes.node,
  width: PropTypes.number
};
