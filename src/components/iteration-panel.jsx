import React from 'react';
import PropTypes from 'prop-types';
import { Tooltip } from 'antd';
import { Button } from './ui/button.tsx';
import { useTranslation } from 'react-i18next';
import { ChevronLeftIcon, ChevronLeftPipeIcon, ChevronRightIcon } from './icons/icons.tsx';

function IterationPanel({
  itemCount,
  selectedItemIndex,
  alwaysAllowPreviousClick = false,
  disabled = false,
  onNextClick,
  onPreviousClick,
  onResetClick
}) {
  const { t } = useTranslation();

  return (
    <div className="IterationPanel">
      <Tooltip title={t('common:reset')} disabled={disabled}>
        <Button variant="outline" disabled={disabled} onClick={onResetClick} size="icon" className="rounded-full">
          <ChevronLeftPipeIcon />
        </Button>
      </Tooltip>
      <Button
        variant="outline"
        disabled={disabled || (!alwaysAllowPreviousClick && selectedItemIndex === 0)}
        onClick={onPreviousClick}
        size="icon"
        className="rounded-full"
      >
        <ChevronLeftIcon />
      </Button>
      <Button
        variant="outline"
        disabled={disabled || selectedItemIndex === itemCount - 1}
        onClick={onNextClick}
        size="icon"
        className="rounded-full"
      >
        <ChevronRightIcon />
      </Button>
    </div>
  );
}

IterationPanel.propTypes = {
  alwaysAllowPreviousClick: PropTypes.bool,
  disabled: PropTypes.bool,
  itemCount: PropTypes.number.isRequired,
  onNextClick: PropTypes.func.isRequired,
  onPreviousClick: PropTypes.func.isRequired,
  onResetClick: PropTypes.func.isRequired,
  selectedItemIndex: PropTypes.number.isRequired
};

export default IterationPanel;
