import { cn } from 'cn';
import React from 'react';
import type { ReactNode } from 'react';
import {
  AlertCircleFilledIcon,
  CircleCheckFilledIcon,
  CircleXFilledIcon,
  InfoCircleFilledIcon
} from './icons/icons.tsx';

/*
 * A result message with the props of antd's Result that the application uses (Phase 5, step 11): a large icon (by
 * default the status's, in its color), a title, a subtitle and actions, centered. The parts are marked with data-slot
 * (result, result-icon, result-title, result-subtitle, result-extra) for the application's styles.
 */

type ResultStatus = 'success' | 'error' | 'info' | 'warning';

type ResultProps = {
  status?: ResultStatus;
  icon?: ReactNode;
  title?: ReactNode;
  subTitle?: ReactNode;
  extra?: ReactNode;
  className?: string;
};

const STATUS_ICONS = {
  success: <CircleCheckFilledIcon aria-label="check-circle" />,
  error: <CircleXFilledIcon aria-label="close-circle" />,
  info: <InfoCircleFilledIcon aria-label="exclamation-circle" />,
  warning: <AlertCircleFilledIcon aria-label="warning" />
};

const STATUS_COLORS = {
  success: 'text-success',
  error: 'text-destructive',
  info: 'text-primary',
  warning: 'text-warning'
};

function Result({ status = 'info', icon, title, subTitle, extra, className }: ResultProps) {
  return (
    <div data-slot="result" className={cn('px-8 py-12', className)}>
      <div
        data-slot="result-icon"
        data-slot-content
        className={cn('mb-6 text-center *:text-[60px]', STATUS_COLORS[status])}
      >
        {icon ?? STATUS_ICONS[status]}
      </div>
      {!!title && (
        <div
          data-slot="result-title"
          data-slot-content
          className="my-2 text-center text-xl leading-[1.2857] text-foreground"
        >
          {title}
        </div>
      )}
      {!!subTitle && (
        <div
          data-slot="result-subtitle"
          data-slot-content
          className="text-center text-sm leading-[1.57] text-foreground"
        >
          {subTitle}
        </div>
      )}
      {!!extra && (
        <div data-slot="result-extra" data-slot-content className="mt-6 text-center *:me-2 *:last:me-0">
          {extra}
        </div>
      )}
    </div>
  );
}

export { Result };
