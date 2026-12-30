import { cn } from 'cn';
import React from 'react';
import { Tooltip } from '../../components/tooltip.tsx';
import { Button } from '../../components/ui/button.tsx';
import { useTranslation } from 'react-i18next';
import DeleteIcon from '../../components/icons/general/delete-icon.tsx';
import MoveUpIcon from '../../components/icons/general/move-up-icon.tsx';
import MoveDownIcon from '../../components/icons/general/move-down-icon.tsx';
import { actionButtonClassName, dangerActionButtonClassName } from '../../components/utility-classes.ts';
import type { MouseEvent, ReactNode } from 'react';
import type { DragAndDropItemState } from '../../components/drag-and-drop-container.tsx';

type ActionButton = {
  key: 'moveUp' | 'moveDown' | 'delete';
  label: string;
  title: string | null;
  icon: ReactNode;
  danger?: boolean;
  disabled: boolean;
};

type CustomCSVLabelProps = {
  index: number;
  children: ReactNode;
  onMoveUp: (index: number) => void;
  onMoveDown: (index: number) => void;
  onDelete: (index: number) => void;
  itemsCount: number;
} & DragAndDropItemState;

function CustomCSVLabel({
  index,
  children,
  onMoveUp,
  onMoveDown,
  onDelete,
  itemsCount,
  dragHandleProps,
  isDragged,
  isOtherDragged
}: CustomCSVLabelProps) {
  const { t } = useTranslation();

  const handleActionButtonWrapperClick = (event: MouseEvent, actionButton: ActionButton) => {
    if (actionButton.disabled) {
      event.stopPropagation();
    }
  };

  const handleActionButtonClick = (event: MouseEvent, actionButton: ActionButton) => {
    event.stopPropagation();

    switch (actionButton.key) {
      case 'moveUp':
        return onMoveUp(index);
      case 'moveDown':
        return onMoveDown(index);
      default:
        return onDelete(index);
    }
  };

  const isDeleteDisabled = itemsCount <= 1;
  const actionButtons: ActionButton[] = [
    { key: 'moveUp', label: 'Move up', title: null, icon: <MoveUpIcon />, disabled: index === 0 },
    { key: 'moveDown', label: 'Move down', title: null, icon: <MoveDownIcon />, disabled: index === itemsCount - 1 },
    {
      key: 'delete',
      label: 'Delete',
      title: t('common:delete'),
      icon: <DeleteIcon />,
      danger: !isDeleteDisabled,
      disabled: isDeleteDisabled
    }
  ];

  const renderActionButtons = () => (
    <div className="ml-[0.8rem] grid w-fit grid-flow-col gap-[3px]">
      {actionButtons.map(actionButton => (
        <div key={actionButton.key} onClick={event => handleActionButtonWrapperClick(event, actionButton)}>
          <Tooltip title={actionButton.title}>
            <Button
              aria-label={actionButton.label}
              variant="ghost"
              size="icon-sm"
              disabled={actionButton.disabled}
              className={actionButton.danger ? dangerActionButtonClassName : actionButtonClassName}
              onClick={event => handleActionButtonClick(event, actionButton)}
            >
              {actionButton.icon}
            </Button>
          </Tooltip>
        </div>
      ))}
    </div>
  );

  return (
    <div
      {...dragHandleProps}
      className={cn(
        'my-2.5 flex items-center rounded-[5px] bg-[hsl(0,0%,97.5%)] pr-2',
        isDragged && 'border border-border-dark',
        isOtherDragged && 'opacity-60'
      )}
    >
      {children}
      <div>{renderActionButtons()}</div>
    </div>
  );
}

export default CustomCSVLabel;
