import React from 'react';
import { Tooltip } from './tooltip.tsx';
import { Button } from './ui/button.tsx';
import { useTranslation } from 'react-i18next';
import { IconChevronLeft, IconChevronLeftPipe, IconChevronRight } from './icons/icons.tsx';

type IterationPanelProps = {
  itemCount: number;
  selectedItemIndex: number;
  alwaysAllowPreviousClick?: boolean;
  disabled?: boolean;
  onNextClick: () => void;
  onPreviousClick: () => void;
  onResetClick: () => void;
};

function IterationPanel({
  itemCount,
  selectedItemIndex,
  alwaysAllowPreviousClick = false,
  disabled = false,
  onNextClick,
  onPreviousClick,
  onResetClick
}: IterationPanelProps) {
  const { t } = useTranslation();

  return (
    <div className="grid auto-cols-max grid-flow-col [align-content:start] items-center gap-control">
      <Tooltip title={t('common:reset')}>
        <Button variant="outline" disabled={disabled} onClick={onResetClick} size="icon" className="rounded-full">
          <IconChevronLeftPipe />
        </Button>
      </Tooltip>
      <Button
        variant="outline"
        disabled={disabled || (!alwaysAllowPreviousClick && selectedItemIndex === 0)}
        onClick={onPreviousClick}
        size="icon"
        className="rounded-full"
      >
        <IconChevronLeft />
      </Button>
      <Button
        variant="outline"
        disabled={disabled || selectedItemIndex === itemCount - 1}
        onClick={onNextClick}
        size="icon"
        className="rounded-full"
      >
        <IconChevronRight />
      </Button>
    </div>
  );
}

export default IterationPanel;
