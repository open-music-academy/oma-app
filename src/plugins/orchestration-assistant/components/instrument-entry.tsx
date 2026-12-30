import React from 'react';
import { cn } from 'cn';
import type { MouseEvent, ReactNode } from 'react';
import { Tooltip } from '../../../components/tooltip.tsx';
import { Button } from '../../../components/ui/button.tsx';
import { useTranslation } from 'react-i18next';
import DeleteIcon from '../../../components/icons/general/delete-icon.tsx';
import MoveUpIcon from '../../../components/icons/general/move-up-icon.tsx';
import MoveDownIcon from '../../../components/icons/general/move-down-icon.tsx';
import { confirmDeleteItem } from '../../../components/confirmation-dialogs.tsx';
import { actionButtonClassName, dangerActionButtonClassName } from '../../../components/utility-classes.ts';
import type { DragAndDropItemState } from '../../../components/drag-and-drop-container.tsx';
import type { Instrument } from '../orchestration-assistant-types.ts';

type InstrumentEntryProps = DragAndDropItemState & {
  index: number;
  itemsCount: number;
  instrument: Instrument;
  isSelected: boolean;
  onMoveUp: (index: number) => void;
  onMoveDown: (index: number) => void;
  onDelete: (index: number) => void;
  onNameClick: () => void;
};

type ActionButton = {
  key: string;
  label: string;
  tooltip?: string;
  icon: ReactNode;
  isDanger?: boolean;
  isDisabled?: boolean;
  onClick: () => void;
};

// An instrument in the editor's list: the whole row is the drag handle, a click on the name opens its settings
export default function InstrumentEntry({
  index,
  itemsCount,
  instrument,
  isSelected,
  dragHandleProps,
  isDragged,
  isOtherDragged,
  onMoveUp,
  onMoveDown,
  onDelete,
  onNameClick
}: InstrumentEntryProps) {
  const { t } = useTranslation('musikisum/educandu-plugin-orchestration-assistant');

  const actionButtons: ActionButton[] = [
    {
      key: 'moveUp',
      label: 'Move up',
      icon: <MoveUpIcon />,
      isDisabled: index === 0,
      onClick: () => onMoveUp(index)
    },
    {
      key: 'moveDown',
      label: 'Move down',
      icon: <MoveDownIcon />,
      isDisabled: index === itemsCount - 1,
      onClick: () => onMoveDown(index)
    },
    {
      key: 'delete',
      label: 'Delete',
      tooltip: t('common:delete'),
      icon: <DeleteIcon />,
      isDanger: true,
      onClick: () => confirmDeleteItem(t, instrument.name!, () => onDelete(index))
    }
  ];

  const handleActionButtonClick = (event: MouseEvent<HTMLButtonElement>, actionButton: ActionButton) => {
    event.stopPropagation();
    actionButton.onClick();
  };

  return (
    <div
      className={cn(
        'flex w-full cursor-grab items-center justify-between pl-1.5',
        isSelected && 'bg-(--oma-background-base)'
      )}
      {...dragHandleProps}
    >
      <div className="cursor-pointer" onClick={onNameClick}>
        {t(instrument.name as string)}
      </div>
      <div className="flex flex-row justify-between">
        {actionButtons.map(actionButton => (
          <div key={actionButton.key}>
            <Tooltip title={actionButton.tooltip}>
              <Button
                aria-label={actionButton.label}
                variant="ghost"
                size="icon-sm"
                disabled={actionButton.isDisabled || isDragged || isOtherDragged}
                className={actionButton.isDanger ? dangerActionButtonClassName : actionButtonClassName}
                onClick={event => handleActionButtonClick(event, actionButton)}
              >
                {actionButton.icon}
              </Button>
            </Tooltip>
          </div>
        ))}
      </div>
    </div>
  );
}
