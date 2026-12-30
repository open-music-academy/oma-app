import React from 'react';
import { cn } from 'cn';
import type { HTMLAttributes, MouseEvent, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Collapse } from './collapse.tsx';
import { Tooltip } from './tooltip.tsx';
import { Button } from './ui/button.tsx';
import DeleteIcon from '../components/icons/general/delete-icon.tsx';
import MoveUpIcon from '../components/icons/general/move-up-icon.tsx';
import MoveDownIcon from '../components/icons/general/move-down-icon.tsx';
import { confirmDeleteItem } from '../components/confirmation-dialogs.tsx';
import { noop } from '../utils/noop.ts';
import { actionButtonClassName, dangerActionButtonClassName } from './utility-classes.ts';

// One item of an editor's list in a collapsible panel: its name in the header, which is the drag handle, and buttons
// to move the item up or down, delete it (after a confirmation) and the caller's own actions.

type ActionButtonInfo = {
  key: string;
  title: string | null;
  icon?: ReactNode;
  danger?: boolean;
  disabled?: boolean;
};

type ExtraActionButtonInfo = ActionButtonInfo & { title: string };

type ItemPanelProps = {
  index?: number;
  // The name, also used in the confirmation before deleting
  header?: string;
  // Shown in the header instead of the name
  headerContent?: ReactNode;
  children: ReactNode;
  dragHandleProps?: HTMLAttributes<HTMLDivElement> | null;
  defaultExpanded?: boolean;
  isDragged?: boolean;
  isOtherDragged?: boolean;
  // For a panel that is a drop zone: whether what is dragged over it would be accepted
  dropState?: 'accepted' | 'rejected' | null;
  itemsCount?: number;
  canDeleteLastItem?: boolean;
  extraActionButtons?: ExtraActionButtonInfo[];
  onMoveUp?: ((index: number) => void) | null;
  onMoveDown?: ((index: number) => void) | null;
  onDelete?: ((index: number) => void) | null;
  onExtraActionButtonClick?: (key: string) => void;
};

const DEFAULT_ITEM_PANEL_EXTRA_ACTION_BUTTONS: ExtraActionButtonInfo[] = [];

function ItemPanel({
  index = 0,
  header = '',
  headerContent = null,
  children,
  dragHandleProps = null,
  defaultExpanded = true,
  isDragged = false,
  isOtherDragged = false,
  dropState = null,
  itemsCount = 1,
  canDeleteLastItem = false,
  extraActionButtons = DEFAULT_ITEM_PANEL_EXTRA_ACTION_BUTTONS,
  onMoveUp = null,
  onMoveDown = null,
  onDelete = null,
  onExtraActionButtonClick = noop
}: ItemPanelProps) {
  const { t } = useTranslation();

  const handleActionButtonWrapperClick = (event: MouseEvent, actionButton: ActionButtonInfo) => {
    if (actionButton.disabled) {
      event.stopPropagation();
    }
  };

  const handleActionButtonClick = (event: MouseEvent, actionButton: ActionButtonInfo) => {
    event.stopPropagation();

    switch (actionButton.key) {
      case 'moveUp':
        return onMoveUp?.(index);
      case 'moveDown':
        return onMoveDown?.(index);
      case 'delete':
        return confirmDeleteItem(t, header, () => onDelete?.(index));
      default:
        return onExtraActionButtonClick(actionButton.key);
    }
  };

  const actionButtons: ActionButtonInfo[] = [];
  if (onMoveUp) {
    actionButtons.push({
      key: 'moveUp',
      title: null,
      icon: <MoveUpIcon />,
      disabled: index === 0
    });
  }
  if (onMoveDown) {
    actionButtons.push({
      key: 'moveDown',
      title: null,
      icon: <MoveDownIcon />,
      disabled: index === itemsCount - 1
    });
  }
  if (onDelete) {
    const isDeleteDisabled = !canDeleteLastItem && itemsCount <= 1;
    actionButtons.push({
      key: 'delete',
      title: t('common:delete'),
      icon: <DeleteIcon />,
      danger: !isDeleteDisabled,
      disabled: isDeleteDisabled
    });
  }

  actionButtons.push(...extraActionButtons);

  const renderActionButtons = () => {
    if (!actionButtons.length) {
      return null;
    }
    return (
      <div className="grid grid-flow-col gap-[3px]">
        {actionButtons.map(actionButton => (
          <div key={actionButton.key} onClick={event => handleActionButtonWrapperClick(event, actionButton)}>
            <Tooltip title={actionButton.title}>
              <Button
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
  };

  return (
    <Collapse
      collapsible="icon"
      defaultActiveKey={defaultExpanded ? 'panel' : undefined}
      headerAlign="center"
      headerVariant="light"
      className={cn(
        'mx-0 my-[10px]',
        isDragged && 'border-border-dark',
        isOtherDragged && 'opacity-60',
        dropState && 'relative rounded-md bg-background-light',
        dropState === 'accepted'
          && "border-success [box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-success)] after:absolute after:inset-0 after:rounded-md after:bg-background-light after:opacity-60 after:content-['']",
        dropState === 'rejected'
          && 'border-destructive [box-shadow:0px_0px_var(--oma-box-shadow-blur)_var(--oma-error)]'
      )}
      items={[
        {
          key: 'panel',
          label: (
            <div {...dragHandleProps} className="line-clamp-1">
              {headerContent ?? header}
            </div>
          ),
          extra: renderActionButtons(),
          children: <div className="bg-white">{children}</div>
        }
      ]}
    />
  );
}

export default ItemPanel;
