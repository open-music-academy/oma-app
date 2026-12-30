import React from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import ModelTemplates from '../model-templates.js';
import ModelRenderFactory from './model-render-factory.jsx';
import cloneDeep from '../../../utils/clone-deep.js';
import { Text } from '../../../components/typography.tsx';
import ItemPanel from '../../../components/item-panel.tsx';
import { Select } from '../../../components/select.tsx';

function ModelPanel({
  index = 0,
  dragHandleProps = null,
  isDragged = false,
  isOtherDragged = false,
  itemsCount = 1,
  canDeleteLastItem = false,
  onMoveUp = null,
  onMoveDown = null,
  onDelete = null,
  content = null,
  updateContent = null
}) {
  const { t } = useTranslation('musikisum/educandu-plugin-progression-models');
  const { modelTemplates } = content;
  const modelTemplate = modelTemplates[index];
  const header = t(modelTemplate.name);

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
    <ItemPanel
      index={index}
      header={header}
      headerContent={createHaeder()}
      dragHandleProps={dragHandleProps}
      isDragged={isDragged}
      isOtherDragged={isOtherDragged}
      itemsCount={itemsCount}
      canDeleteLastItem={canDeleteLastItem}
      onMoveUp={onMoveUp}
      onMoveDown={onMoveDown}
      onDelete={onDelete}
    >
      <ModelRenderFactory index={index} content={content} updateContent={updateContent} />
    </ItemPanel>
  );
}

ModelPanel.propTypes = {
  canDeleteLastItem: PropTypes.bool,
  index: PropTypes.number,
  dragHandleProps: PropTypes.object,
  isDragged: PropTypes.bool,
  isOtherDragged: PropTypes.bool,
  itemsCount: PropTypes.number,
  onDelete: PropTypes.func,
  onMoveDown: PropTypes.func,
  onMoveUp: PropTypes.func,
  content: PropTypes.object,
  updateContent: PropTypes.func
};

export default ModelPanel;
