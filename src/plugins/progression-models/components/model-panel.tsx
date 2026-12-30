import React from 'react';
import { useTranslation } from 'react-i18next';
import ModelTemplates from '../model-templates.ts';
import ModelRenderFactory from './model-render-factory.tsx';
import cloneDeep from '../../../utils/clone-deep.ts';
import { Text } from '../../../components/typography.tsx';
import ItemPanel from '../../../components/item-panel.tsx';
import { Select } from '../../../components/select.tsx';
import type { DragAndDropItemState } from '../../../components/drag-and-drop-container.tsx';
import type { ProgressionModelsContent } from '../progression-models-info.tsx';

type ModelPanelProps = DragAndDropItemState & {
  index: number;
  itemsCount: number;
  canDeleteLastItem?: boolean;
  onMoveUp: (index: number) => void;
  onMoveDown: (index: number) => void;
  onDelete: (index: number) => void;
  content: ProgressionModelsContent;
  updateContent: (newContentValues: Partial<ProgressionModelsContent>) => void;
};

function ModelPanel({
  index,
  dragHandleProps,
  isDragged,
  isOtherDragged,
  itemsCount,
  canDeleteLastItem = false,
  onMoveUp,
  onMoveDown,
  onDelete,
  content,
  updateContent
}: ModelPanelProps) {
  const { t } = useTranslation('musikisum/educandu-plugin-progression-models');
  const { modelTemplates } = content;
  const modelTemplate = modelTemplates[index];
  const header = t(modelTemplate.name);

  const onModelSelectionChange = (model: string) => {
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

  const headerContent = (
    <div className="flex items-center">
      <Text>{t('selectModel')}</Text>
      <Select
        className="ml-[15px] w-60"
        value={header}
        onChange={value => onModelSelectionChange(value as string)}
        options={ModelTemplates.getAvailableModels.map(modelName => ({ value: modelName, label: t(modelName) }))}
      />
    </div>
  );

  return (
    <ItemPanel
      index={index}
      header={header}
      headerContent={headerContent}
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

export default ModelPanel;
