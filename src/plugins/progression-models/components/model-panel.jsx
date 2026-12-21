import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { useTranslation } from 'react-i18next';
import ModelTemplates from '../model-templates.js';
import ModelRenderFactory from './model-render-factory.jsx';
import cloneDeep from '../../../utils/clone-deep.js';
import { Text } from '../../../components/typography.tsx';
import { Collapse } from '../../../components/collapse.tsx';
import { Select } from '../../../components/select.tsx';
import { Tooltip } from '../../../components/tooltip.tsx';
import { Button } from '../../../components/ui/button.tsx';
import DeleteIcon from '../../../components/icons/general/delete-icon.jsx';
import MoveUpIcon from '../../../components/icons/general/move-up-icon.jsx';
import MoveDownIcon from '../../../components/icons/general/move-down-icon.jsx';
import { confirmDeleteItem } from '../../../components/confirmation-dialogs.jsx';
import { noop } from '../../../utils/noop.ts';
import { actionButtonClassName, dangerActionButtonClassName } from '../../../components/utility-classes.ts';

const DEFAULT_MODEL_PANEL_EXTRA_ACTION_BUTTONS = [];

function ModelPanel({
  index = 0,
  dragHandleProps = null,
  isDragged = false,
  isOtherDragged = false,
  itemsCount = 1,
  canDeleteLastItem = false,
  extraActionButtons = DEFAULT_MODEL_PANEL_EXTRA_ACTION_BUTTONS,
  onMoveUp = null,
  onMoveDown = null,
  onDelete = null,
  onExtraActionButtonClick = noop,
  content = null,
  updateContent = null
}) {
  const { t } = useTranslation('musikisum/educandu-plugin-progression-models');
  const { modelTemplates } = content;
  const modelTemplate = modelTemplates[index];
  const header = t(modelTemplate.name);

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

  const onModelSelectionChange = model => {
    const oldModelTemplate = modelTemplates[index];
    modelTemplates.splice(index, 1);
    const newModelTemplate = cloneDeep(ModelTemplates.getModelTemplate(model));
    newModelTemplate.key = oldModelTemplate.key;
    if (
      model !== 'lamento'
      && newModelTemplate.availableKeys
      && newModelTemplate.availableKeys.includes(oldModelTemplate.modelKey)
    ) {
      newModelTemplate.modelKey = oldModelTemplate.modelKey;
    }
    modelTemplates.splice(index, 0, newModelTemplate);
    updateContent({ modelTemplates, selectedModel: model });
  };

  const getOptionsForModelSelect = () => {
    const options = ModelTemplates.getAvailableModels.reduce((akku, modelName) => {
      const so = {
        value: modelName,
        label: t(modelName)
      };
      akku.push(so);
      return akku;
    }, []);
    return options;
  };

  const createHaeder = () => {
    return (
      <div className="modelSelector">
        <Text className="iu-first">{t('selectModel')}</Text>
        <Select
          className="inspectorElement"
          style={{ width: 240, marginLeft: '15px' }}
          value={header}
          onChange={onModelSelectionChange}
          options={getOptionsForModelSelect()}
        />
      </div>
    );
  };

  return (
    <Collapse
      collapsible="icon"
      defaultActiveKey="panel"
      className={classNames('ItemPanel', { 'is-dragged': isDragged, 'is-other-dragged': isOtherDragged })}
      items={[
        {
          key: 'panel',
          label: (
            <div {...dragHandleProps} className="ItemPanel-header">
              {createHaeder(header)}
            </div>
          ),
          extra: renderActionButtons(),
          children: (
            <div className="ItemPanel-contentWrapper">
              <ModelRenderFactory index={index} content={content} updateContent={updateContent} />
            </div>
          )
        }
      ]}
    />
  );
}

ModelPanel.propTypes = {
  canDeleteLastItem: PropTypes.bool,
  extraActionButtons: PropTypes.arrayOf(
    PropTypes.shape({
      key: PropTypes.string.isRequired,
      title: PropTypes.string.isRequired,
      icon: PropTypes.node,
      danger: PropTypes.bool,
      disabled: PropTypes.bool
    })
  ),
  index: PropTypes.number,
  dragHandleProps: PropTypes.object,
  isDragged: PropTypes.bool,
  isOtherDragged: PropTypes.bool,
  itemsCount: PropTypes.number,
  onDelete: PropTypes.func,
  onExtraActionButtonClick: PropTypes.func,
  onMoveDown: PropTypes.func,
  onMoveUp: PropTypes.func,
  content: PropTypes.object,
  updateContent: PropTypes.func
};

export default ModelPanel;
