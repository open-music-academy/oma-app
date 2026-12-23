import PropTypes from 'prop-types';
import classNames from 'classnames';
import { IconChevronRight } from './icons/icons.tsx';
import React, { Fragment, useState } from 'react';
import { contentWidthClassName } from './utility-classes.ts';

export const COLLAPSIBLE_COLOR = {
  green: 'green',
  blue: 'blue',
  orange: 'orange',
  red: 'red'
};

const HEADER_COLOR_CLASSES = {
  [COLLAPSIBLE_COLOR.green]: 'border-(--oma-banner-green-border) bg-(--oma-banner-green)',
  [COLLAPSIBLE_COLOR.blue]: 'border-(--oma-banner-blue-border) bg-(--oma-banner-blue)',
  [COLLAPSIBLE_COLOR.orange]: 'border-(--oma-banner-orange-border) bg-(--oma-banner-orange)',
  [COLLAPSIBLE_COLOR.red]: 'border-(--oma-banner-red-border) bg-(--oma-banner-red)'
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

    const iconClasses = classNames('flex', standalone ? 'self-center text-[28px]' : 'text-[1.5em]');

    return <div className={iconClasses}>{icon}</div>;
  };

  const renderContent = ({ standalone }) => {
    const contentClasses = classNames(
      'Collapsible-content overflow-x-hidden p-4',
      {
        'Collapsible-content--standalone grid grid-flow-col items-center [justify-content:start] gap-content':
          standalone
      },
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
    'Collapsible-header grid grid-flow-col grid-cols-[auto_1fr_auto] items-center gap-control-wide overflow-x-hidden rounded-md border px-4 py-3',
    HEADER_COLOR_CLASSES[color] || 'border-border-light bg-background-light',
    { 'is-above-content': isExpanded || (!isCollapsible && title) },
    customColorSchemeClassName
  );

  return (
    <div className={`Collapsible ${contentWidthClassName(width)} mx-auto my-0`}>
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
            <IconChevronRight
              aria-label="right"
              className={classNames(
                'mr-0 ml-auto inline-block text-(length:--oma-font-size-sm) [transition:all_0.3s_ease]',
                isExpanded && '[transform:rotate(90deg)]'
              )}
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
