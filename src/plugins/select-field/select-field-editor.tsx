import { Radio } from '../../components/radio.tsx';
import { Button } from '../../components/ui/button.tsx';
import Info from '../../components/info.tsx';
import React, { useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { IconPlus } from '../../components/icons/icons.tsx';
import ItemPanel from '../../components/item-panel.tsx';
import StepSlider from '../../components/step-slider.tsx';
import { createDefaultItem } from './select-field-utils.ts';
import MarkdownInput from '../../components/markdown-input.tsx';
import ObjectWidthSlider from '../../components/object-width-slider.tsx';
import { MAXIMUM_MAX_COLUMNS_VALUE, SELECT_FIELD_MODE } from './constants.ts';
import DragAndDropContainer from '../../components/drag-and-drop-container.tsx';
import { swapItemsAt, removeItemAt, replaceItemAt, moveItem } from '../../utils/array-utils.js';
import { Form, FormItem } from '../../components/form.tsx';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { SelectFieldContent } from './select-field-utils.ts';
import type { RadioChangeEvent } from '../../components/radio.tsx';
import type { ChangeEvent } from 'react';
import type { DragAndDropItem } from '../../components/drag-and-drop-container.tsx';

const RadioButton = Radio.Button;
const RadioGroup = Radio.Group;

export default function SelectFieldEditor({ content, onContentChanged }: SectionEditorProps<SelectFieldContent>) {
  const droppableIdRef = useRef(useId());
  const { t } = useTranslation('selectField');
  const { mode, label, maxColumns, width, items } = content;

  const updateContent = (newContentValues: Partial<SelectFieldContent>) => {
    onContentChanged({ ...content, ...newContentValues });
  };

  const handleModeChange = (event: RadioChangeEvent<SelectFieldContent['mode']>) => {
    updateContent({ mode: event.target.value });
  };

  const handleLabelChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    updateContent({ label: event.target.value });
  };

  const handleMaxColumnsChange = (value: number) => {
    updateContent({ maxColumns: value });
  };

  const handleWidthChange = (value: number) => {
    updateContent({ width: value });
  };

  const handleItemChange = (index: number, newValues: Partial<SelectFieldContent['items'][number]>) => {
    updateContent({ items: replaceItemAt(items, { ...items[index], ...newValues }, index) });
  };

  const handleItemMoveUp = (index: number) => {
    updateContent({ items: swapItemsAt(items, index, index - 1) });
  };

  const handleItemMoveDown = (index: number) => {
    updateContent({ items: swapItemsAt(items, index, index + 1) });
  };

  const handleItemMove = (fromIndex: number, toIndex: number) => {
    updateContent({ items: moveItem(items, fromIndex, toIndex) });
  };

  const handleItemDelete = (index: number) => {
    updateContent({ items: removeItemAt(items, index) });
  };

  const handleItemAdd = () => {
    updateContent({ items: [...items, createDefaultItem()] });
  };

  const dragAndDropPanelItems: DragAndDropItem[] = items.map((item, index) => ({
    key: item.key,
    render: ({ dragHandleProps, isDragged, isOtherDragged }) => {
      return (
        <ItemPanel
          index={index}
          isDragged={isDragged}
          isOtherDragged={isOtherDragged}
          dragHandleProps={dragHandleProps}
          itemsCount={items.length}
          header={t('itemNumber', { number: index + 1 })}
          onMoveUp={handleItemMoveUp}
          onMoveDown={handleItemMoveDown}
          onDelete={handleItemDelete}
        >
          <FormItem label={t('common:label')} columns="editor">
            <MarkdownInput
              inline
              value={item.text}
              onChange={event => handleItemChange(index, { text: event.target.value })}
            />
          </FormItem>
        </ItemPanel>
      );
    }
  }));

  return (
    <div>
      <Form labelAlign="left">
        <FormItem label={t('mode')} columns="editor">
          <RadioGroup value={mode} onChange={handleModeChange}>
            <RadioButton value={SELECT_FIELD_MODE.singleSelection}>{t('mode_singleSelection')}</RadioButton>
            <RadioButton value={SELECT_FIELD_MODE.multiSelection}>{t('mode_multiSelection')}</RadioButton>
          </RadioGroup>
        </FormItem>
        <FormItem label={t('common:label')} columns="editor">
          <MarkdownInput inline value={label} onChange={handleLabelChange} />
        </FormItem>
        <FormItem label={<Info tooltip={t('common:widthInfo')}>{t('maxColumns')}</Info>} columns="editor">
          <StepSlider
            min={1}
            step={1}
            labelsStep={1}
            max={MAXIMUM_MAX_COLUMNS_VALUE}
            value={maxColumns}
            onChange={handleMaxColumnsChange}
          />
        </FormItem>
        <FormItem label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>} columns="editor">
          <ObjectWidthSlider value={width} onChange={handleWidthChange} />
        </FormItem>
        <DragAndDropContainer
          droppableId={droppableIdRef.current}
          items={dragAndDropPanelItems}
          onItemMove={handleItemMove}
        />
        <Button onClick={handleItemAdd}>
          <IconPlus />
          {t('addItem')}
        </Button>
      </Form>
    </div>
  );
}
