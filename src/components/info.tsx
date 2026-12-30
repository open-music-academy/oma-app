import React from 'react';
import type { ReactNode } from 'react';
import { Tooltip } from './tooltip.tsx';
import classNames from 'classnames';
import { IconInfoCircle } from './icons/icons.tsx';

type InfoProps = {
  children?: ReactNode;
  iconAfterContent?: boolean;
  tooltip?: ReactNode;
  className?: string;
};

function Info({ children = null, iconAfterContent = false, tooltip = null, className = '' }: InfoProps) {
  return (
    <span className={`Info relative ${className}`}>
      {!!iconAfterContent && children}
      {!!tooltip && (
        <Tooltip title={tooltip}>
          <IconInfoCircle
            aria-label="Info"
            className={classNames(
              'text-secondary-dark cursor-help',
              iconAfterContent
                ? 'mx-control my-0'
                : 'absolute inset-y-0 left-[calc(-1*(var(--oma-font-size)+5px))] my-auto'
            )}
          />
        </Tooltip>
      )}
      {!tooltip && (
        <IconInfoCircle
          aria-label="Info"
          className="absolute inset-y-0 left-[calc(-1*(var(--oma-font-size)+5px))] my-auto text-secondary-dark"
        />
      )}
      {!iconAfterContent && children}
    </span>
  );
}

export default Info;
