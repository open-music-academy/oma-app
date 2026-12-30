import { Radio } from '../../components/radio.tsx';
import { Button } from '../../components/ui/button.tsx';
import Info from '../../components/info.tsx';
import { useTranslation } from 'react-i18next';
import { IconPlus } from '../../components/icons/icons.tsx';
import React, { Fragment, useId, useRef } from 'react';
import ItemPanel from '../../components/item-panel.tsx';
import StepSlider from '../../components/step-slider.tsx';
import CatalogItemEditor from './catalog-item-editor.tsx';
import MarkdownInput from '../../components/markdown-input.tsx';
import ObjectWidthSlider from '../../components/object-width-slider.tsx';
import DragAndDropContainer from '../../components/drag-and-drop-container.tsx';
import { createDefaultItem, consolidateForDisplayMode } from './catalog-utils.ts';
import { TILES_HOVER_EFFECT, MAX_ALLOWED_TILES_PER_ROW, DISPLAY_MODE } from './constants.ts';
import { swapItemsAt, removeItemAt, replaceItemAt, moveItem } from '../../utils/array-utils.ts';
import { Form, FormItem } from '../../components/form.tsx';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { CatalogContent } from './catalog-utils.ts';
import type { ChangeEvent } from 'react';
import type { RadioChangeEvent } from '../../components/radio.tsx';
import type { DragAndDropItem } from '../../components/drag-and-drop-container.tsx';
import type { CatalogItem } from './catalog-utils.ts';

const RadioButton = Radio.Button;
const RadioGroup = Radio.Group;

function CatalogEditor({ content, onContentChanged }: SectionEditorProps<CatalogContent>) {
  const droppableIdRef = useRef(useId());
  const { t } = useTranslation('catalog');

  const { title, displayMode, width, items, imageTilesConfig } = content;

  const triggerChange = (newContentValues: Partial<CatalogContent>) => {
    const newContent = consolidateForDisplayMode({ ...content, ...newContentValues });
    onContentChanged(newContent);
  };

  const handleTitleChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    triggerChange({ title: event.target.value });
  };

  const handleWidthChange = (value: number) => {
    triggerChange({ width: value });
  };

  const handleDisplayModeChange = (event: RadioChangeEvent<CatalogContent['displayMode']>) => {
    triggerChange({ displayMode: event.target.value });
  };

  const handleMaxTilesPerRowChange = (value: number) => {
    triggerChange({ imageTilesConfig: { ...imageTilesConfig, maxTilesPerRow: value } });
  };

  const handleHoverEffectChange = (event: RadioChangeEvent<CatalogContent['imageTilesConfig']['hoverEffect']>) => {
    triggerChange({ imageTilesConfig: { ...imageTilesConfig, hoverEffect: event.target.value } });
  };

  const handleItemChange = (index: number, newValues: Partial<CatalogContent['items'][number]>) => {
    triggerChange({ items: replaceItemAt(items, { ...items[index], ...newValues }, index) });
  };

  const handleItemMoveUp = (index: number) => {
    triggerChange({ items: swapItemsAt(items, index, index - 1) });
  };

  const handleItemMoveDown = (index: number) => {
    triggerChange({ items: swapItemsAt(items, index, index + 1) });
  };

  const handleItemMove = (fromIndex: number, toIndex: number) => {
    triggerChange({ items: moveItem(items, fromIndex, toIndex) });
  };

  const handleItemDelete = (index: number) => {
    triggerChange({ items: removeItemAt(items, index) });
  };

  const handleItemAdd = () => {
    triggerChange({ items: [...items, createDefaultItem()] });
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
          header={`${t('itemNumber', { number: index + 1 })}${item.title ? ': ' : ''}${item.title}`}
          onMoveUp={handleItemMoveUp}
          onMoveDown={handleItemMoveDown}
          onDelete={handleItemDelete}
        >
          <CatalogItemEditor
            item={item}
            enableImageEditing={displayMode === DISPLAY_MODE.imageTiles}
            onChange={(newItem: CatalogItem) => handleItemChange(index, newItem)}
          />
        </ItemPanel>
      );
    }
  }));

  return (
    <div>
      <Form layout="horizontal" labelAlign="left">
        <FormItem label={t('headline')} columns="editor">
          <MarkdownInput inline value={title} onChange={handleTitleChange} />
        </FormItem>
        <FormItem label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>} columns="editor">
          <ObjectWidthSlider value={width} onChange={handleWidthChange} />
        </FormItem>
        <FormItem label={t('common:displayMode')} columns="editor">
          <RadioGroup value={displayMode} onChange={handleDisplayModeChange}>
            <RadioButton value={DISPLAY_MODE.linkList}>{t('displayMode_linkList')}</RadioButton>
            <RadioButton value={DISPLAY_MODE.imageTiles}>{t('displayMode_imageTiles')}</RadioButton>
          </RadioGroup>
        </FormItem>
        {displayMode === DISPLAY_MODE.imageTiles && (
          <Fragment>
            <FormItem label={t('tilesPerRow')} columns="editor">
              <StepSlider
                min={1}
                step={1}
                labelsStep={1}
                max={MAX_ALLOWED_TILES_PER_ROW}
                value={imageTilesConfig.maxTilesPerRow}
                onChange={handleMaxTilesPerRowChange}
              />
            </FormItem>
            <FormItem label={t('hoverEffect')} columns="editor">
              <RadioGroup value={imageTilesConfig.hoverEffect} onChange={handleHoverEffectChange}>
                <RadioButton value={TILES_HOVER_EFFECT.none}>{t('hoverEffect_none')}</RadioButton>
                <RadioButton value={TILES_HOVER_EFFECT.colorizeZoom}>{t('hoverEffect_colorizeZoom')}</RadioButton>
              </RadioGroup>
            </FormItem>
          </Fragment>
        )}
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

export default CatalogEditor;
