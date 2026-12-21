import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { useTranslation } from 'react-i18next';
import { Collapse } from './collapse.tsx';
import { Tooltip } from './tooltip.tsx';
import { Button } from './ui/button.tsx';
import DeleteIcon from '../components/icons/general/delete-icon.jsx';
import MoveUpIcon from '../components/icons/general/move-up-icon.jsx';
import MoveDownIcon from '../components/icons/general/move-down-icon.jsx';
import { confirmDeleteItem } from '../components/confirmation-dialogs.jsx';
import { noop } from '../utils/noop.ts';
import { actionButtonClassName, dangerActionButtonClassName } from './utility-classes.ts';

const DEFAULT_ITEM_PANEL_EXTRA_ACTION_BUTTONS = [];

function ItemPanel({
  index = 0,
  header = '',
  children,
  dragHandleProps = null,
  isDragged = false,
  isOtherDragged = false,
  itemsCount = 1,
  canDeleteLastItem = false,
  extraActionButtons = DEFAULT_ITEM_PANEL_EXTRA_ACTION_BUTTONS,
  onMoveUp = null,
  onMoveDown = null,
  onDelete = null,
  onExtraActionButtonClick = noop
}) {
  const { t } = useTranslation();

  const handleActionButtonWrapperClick = (event, actionButton) => {
    if (actionButton.disabled) {
      event.stopPropagation();
    }
  };

  const handleActionButtonClick = (event, actionButton) => {
    event.stopPropagation();

    switch (actionButton.key) {
      case 'moveUp':
        return onMoveUp(index);
      case 'moveDown':
        return onMoveDown(index);
      case 'delete':
        return confirmDeleteItem(t, header, () => onDelete(index));
      default:
        return onExtraActionButtonClick(actionButton.key);
    }
  };

  const actionButtons = [];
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
      <div className="ItemPanel-actionButtons">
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

  const classes = classNames('ItemPanel', { 'is-dragged': isDragged }, { 'is-other-dragged': isOtherDragged });

  return (
    <Collapse
      collapsible="icon"
      defaultActiveKey="panel"
      className={classes}
      items={[
        {
          key: 'panel',
          label: (
            <div {...dragHandleProps} className="ItemPanel-header">
              {header}
            </div>
          ),
          extra: renderActionButtons(),
          children: <div className="ItemPanel-contentWrapper">{children}</div>
        }
      ]}
    />
  );
}

ItemPanel.propTypes = {
  canDeleteLastItem: PropTypes.bool,
  children: PropTypes.node.isRequired,
  extraActionButtons: PropTypes.arrayOf(
    PropTypes.shape({
      key: PropTypes.string.isRequired,
      title: PropTypes.string.isRequired,
      icon: PropTypes.node,
      danger: PropTypes.bool,
      disabled: PropTypes.bool
    })
  ),
  header: PropTypes.string,
  index: PropTypes.number,
  dragHandleProps: PropTypes.object,
  isDragged: PropTypes.bool,
  isOtherDragged: PropTypes.bool,
  itemsCount: PropTypes.number,
  onDelete: PropTypes.func,
  onExtraActionButtonClick: PropTypes.func,
  onMoveDown: PropTypes.func,
  onMoveUp: PropTypes.func
};

export default ItemPanel;
