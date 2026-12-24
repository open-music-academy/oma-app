import React from 'react';
import type { MouseEvent, ReactNode } from 'react';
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
} as const;

type EmptyStateStatus = (typeof EMPTY_STATE_STATUS)[keyof typeof EMPTY_STATE_STATUS];

type EmptyStateButton = {
  icon?: ReactNode;
  text: ReactNode;
  subtext?: ReactNode;
  isDisabled?: boolean;
  isDefaultType?: boolean;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
};

type EmptyStateProps = {
  icon?: ReactNode;
  title?: ReactNode;
  subtitle?: ReactNode;
  button?: EmptyStateButton | null;
  compact?: boolean;
  status?: EmptyStateStatus;
};

const DEFAULT_ICONS: Record<EmptyStateStatus, ReactNode> = {
  success: <ConfirmationIcon />,
  info: <InformationIcon />,
  warning: <WarningIcon />,
  error: <WarningIcon />
};

function EmptyState({
  icon = null,
  title = null,
  subtitle = null,
  button = null,
  compact = false,
  status = EMPTY_STATE_STATUS.info
}: EmptyStateProps) {
  const actions = button
    ? [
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
      ]
    : [];

  return (
    <div>
      <Result
        icon={icon || DEFAULT_ICONS[status]}
        title={title}
        status={status}
        subTitle={
          subtitle ? (
            <div className="mx-auto my-0 max-w-[400px] pt-content text-(length:--oma-font-size-sm) text-foreground-secondary">
              {subtitle}
            </div>
          ) : null
        }
        extra={actions}
        className={compact ? 'p-0' : undefined}
      />
    </div>
  );
}

export default EmptyState;
