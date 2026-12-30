import React, { useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import Inspector from './components/inspector.tsx';
import ModelPanel from './components/model-panel.tsx';
import updateValidation from './update-validation.ts';
import Info from '../../components/info.tsx';
import ObjectWidthSlider from '../../components/object-width-slider.tsx';
import DragAndDropContainer from '../../components/drag-and-drop-container.tsx';
import { swapItemsAt, removeItemAt, moveItem } from '../../utils/array-utils.js';
import { Form, FormItem } from '../../components/form.tsx';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { ProgressionModelsContent } from './progression-models-info.tsx';
import type { DragAndDropItem } from '../../components/drag-and-drop-container.tsx';

export default function ProgressionModelsEditor({
  content,
  onContentChanged
}: SectionEditorProps<ProgressionModelsContent>) {
  const { t } = useTranslation('musikisum/educandu-plugin-progression-models');

  const validatedContent = updateValidation.validateContentAfterUpdates(content);
  const { modelTemplates, width } = validatedContent;

  const droppableIdRef = useRef(useId());

  const updateContent = (newContentValues: Partial<ProgressionModelsContent>) => {
    onContentChanged({ ...validatedContent, ...newContentValues });
  };

  const handleItemMove = (fromIndex: number, toIndex: number) => {
    const newModelTemplates = moveItem(modelTemplates, fromIndex, toIndex);
    updateContent({ modelTemplates: newModelTemplates });
  };

  const handleDeleteModel = (index: number) => {
    const newModelTemplates = removeItemAt(modelTemplates, index);
    updateContent({ modelTemplates: newModelTemplates });
  };

  const handleMoveModelUp = (index: number) => {
    const newModelTemplates = swapItemsAt(modelTemplates, index, index - 1);
    updateContent({ modelTemplates: newModelTemplates });
  };

  const handleMoveModelDown = (index: number) => {
    const newModelTemplates = swapItemsAt(modelTemplates, index, index + 1);
    updateContent({ modelTemplates: newModelTemplates });
  };

  const handleWidthChange = (value: number) => {
    updateContent({ width: value });
  };

  const dragAndDropItems: DragAndDropItem[] = modelTemplates.map((modelTemplate, index, arr) => ({
    key: modelTemplate.key,
    render: ({ dragHandleProps, isDragged, isOtherDragged }) => (
      <ModelPanel
        index={index}
        dragHandleProps={dragHandleProps}
        isDragged={isDragged}
        isOtherDragged={isOtherDragged}
        itemsCount={arr.length}
        canDeleteLastItem
        onMoveUp={handleMoveModelUp}
        onMoveDown={handleMoveModelDown}
        onDelete={handleDeleteModel}
        content={validatedContent}
        updateContent={updateContent}
      />
    )
  }));

  return (
    <div>
      <Form labelAlign="left" className="w-full">
        <FormItem>
          {modelTemplates.length === 0 ? (
            <div className="h-20 bg-(--oma-background-light) text-center leading-[80px]">{t('noModel')}</div>
          ) : (
            <DragAndDropContainer
              droppableId={droppableIdRef.current}
              items={dragAndDropItems}
              onItemMove={handleItemMove}
            />
          )}
        </FormItem>
        <FormItem>
          <Inspector content={validatedContent} updateContent={updateContent} />
        </FormItem>
        <FormItem
          className="mt-[45px] border-t border-t-[#bfbfbf] pt-[30px]"
          label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>}
          columns="editor"
        >
          <ObjectWidthSlider value={width ?? 100} onChange={handleWidthChange} />
        </FormItem>
      </Form>
    </div>
  );
}
