import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { Tooltip } from '../../components/tooltip.tsx';
import { Button } from '../../components/ui/button.tsx';
import { useTranslation } from 'react-i18next';
import DeleteIcon from '../../components/icons/general/delete-icon.jsx';
import MoveUpIcon from '../../components/icons/general/move-up-icon.jsx';
import MoveDownIcon from '../../components/icons/general/move-down-icon.jsx';
import { noop } from '../../utils/noop.ts';
import { actionButtonClassName, dangerActionButtonClassName } from '../../components/utility-classes.ts';

const DEFAULT_CUSTOM_CSVLABEL_EXTRA_ACTION_BUTTONS = [];

function CustomCSVLabel({
  index = 0,
  children,
  onMoveUp = null,
  onDelete = null,
  isDragged = false,
  itemsCount = 1,
  onMoveDown = null,
  arrayLength,
  isOtherDragged = false,
  dragHandleProps = null,
  canDeleteLastItem = false,
  extraActionButtons = DEFAULT_CUSTOM_CSVLABEL_EXTRA_ACTION_BUTTONS,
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
        return onDelete(index);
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
      <div className="ItemPanel-actionButtons" style={{ width: 'fit-content', marginLeft: '0.8rem' }}>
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
    <div
      style={{ marginBottom: index < arrayLength - 1 ? '-0.3rem' : '1rem' }}
      {...dragHandleProps}
      className={classNames(
        'ItemPanel',
        'List-TemplateItem',
        'flex items-center rounded-[5px] bg-[hsl(0,0%,97.5%)] pr-2',
        {
          'is-dragged': isDragged,
          'is-other-dragged': isOtherDragged
        }
      )}
    >
      {children}
      <div>{renderActionButtons()}</div>
    </div>
  );
}

CustomCSVLabel.propTypes = {
  arrayLength: PropTypes.number.isRequired,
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

export default CustomCSVLabel;
