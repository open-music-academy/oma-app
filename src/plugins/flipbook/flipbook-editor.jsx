import React, { useId, useRef, useState } from 'react';
import { Modal } from '../../components/modal.tsx';
import { Checkbox } from '../../components/checkbox.tsx';
import { Input } from '../../components/input.tsx';
import { Select } from '../../components/select.tsx';
import { Button } from '../../components/ui/button.tsx';
import { useTranslation } from 'react-i18next';
import { PlusIcon } from '../../components/icons/icons.tsx';
import Info from '../../components/info.jsx';
import UrlInput from '../../components/url-input.jsx';
import ItemPanel from '../../components/item-panel.jsx';
import StepSlider from '../../components/step-slider.jsx';
import { SOURCE_TYPE } from '../../domain/constants.js';
import AbcInput from '../../components/abc-input.jsx';
import MarkdownInput from '../../components/markdown-input.jsx';
import { sectionEditorProps } from '../../ui/default-prop-types.js';
import ObjectWidthSlider from '../../components/object-width-slider.jsx';
import DragAndDropContainer from '../../components/drag-and-drop-container.jsx';
import { swapItemsAt, removeItemAt, moveItem } from '../../utils/array-utils.js';
import { useNumberWithUnitFormat } from '../../components/locale-context.jsx';
import FlipbookPageFlip from './flipbook-page-flip.jsx';
import MediaRangeSelector from '../../components/media-player/media-range-selector.jsx';
import { Form, FormItem } from '../../components/form.tsx';

const PAGE_TYPES = ['image', 'text', 'image+text', 'abc'];
const IMAGE_SOURCE_TYPES = [
  SOURCE_TYPE.mediaLibrary,
  SOURCE_TYPE.roomMedia,
  SOURCE_TYPE.external,
  SOURCE_TYPE.wikimedia
];
const AUDIO_SOURCE_TYPES = [SOURCE_TYPE.mediaLibrary, SOURCE_TYPE.roomMedia, SOURCE_TYPE.external, SOURCE_TYPE.youtube];

function secondsToTimecode(secs) {
  if (secs === null || typeof secs === 'undefined') {
    return '';
  }
  const m = Math.floor(Number(secs) / 60);
  const s = Math.floor(Number(secs) % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function timecodeToSeconds(str) {
  const trimmed = (str || '').trim();
  if (!trimmed) {
    return null;
  }
  const colonIdx = trimmed.indexOf(':');
  if (colonIdx !== -1) {
    const m = parseInt(trimmed.slice(0, colonIdx), 10);
    const s = parseInt(trimmed.slice(colonIdx + 1), 10);
    if (!Number.isNaN(m) && !Number.isNaN(s)) {
      return m * 60 + s;
    }
  }
  const n = parseFloat(trimmed);
  return Number.isNaN(n) ? null : n;
}

function createPage(type) {
  const base = { key: crypto.randomUUID(), type, image: '', text: '' };
  if (type === 'abc') {
    return { ...base, markdown: '' };
  }
  if (type === 'image+text') {
    return { ...base, imagePosition: 'none', imageSize: 100 };
  }
  return base;
}

export default function FlipbookEditor({ content, onContentChanged }) {
  const droppableIdRef = useRef(useId());
  const { t } = useTranslation('musikisum/educandu-plugin-flipbook');
  const pxFormatter = useNumberWithUnitFormat({ unit: 'px', useGrouping: false });
  const percentFormatter = useNumberWithUnitFormat({ unit: '%', useGrouping: false });
  const [timecodeModalOpen, setTimecodeModalOpen] = useState(false);
  const [editingTimecodes, setEditingTimecodes] = useState([]);
  const {
    pages,
    width,
    height = 550,
    showCover = false,
    coverTitle = '',
    coverSubtitle = '',
    coverEdition = '',
    audioUrl = '',
    audioPlaybackRange = [0, 1],
    audioWidth = 100,
    audioTimecodes = []
  } = content;

  const updateContent = updates => onContentChanged({ ...content, ...updates });

  const handleOpenTimecodeModal = () => {
    setEditingTimecodes(pages.map((_, i) => secondsToTimecode(audioTimecodes[i])));
    setTimecodeModalOpen(true);
  };

  const handleSaveTimecodes = () => {
    updateContent({ audioTimecodes: editingTimecodes.map(timecodeToSeconds) });
    setTimecodeModalOpen(false);
  };

  const handlePageChange = (key, changes) => {
    updateContent({ pages: pages.map(p => (p.key === key ? { ...p, ...changes } : p)) });
  };

  const handleAddPage = type => {
    updateContent({ pages: [...pages, createPage(type)] });
  };

  const handleDeletePage = index => {
    updateContent({ pages: removeItemAt(pages, index) });
  };

  const handleMoveUp = index => {
    updateContent({ pages: swapItemsAt(pages, index, index - 1) });
  };

  const handleMoveDown = index => {
    updateContent({ pages: swapItemsAt(pages, index, index + 1) });
  };

  const handleMovePage = (fromIndex, toIndex) => {
    updateContent({ pages: moveItem(pages, fromIndex, toIndex) });
  };

  const renderPageItemPanel = ({ page, index, dragHandleProps, isDragged, isOtherDragged }) => (
    <ItemPanel
      key={page.key}
      index={index}
      itemsCount={pages.length}
      isDragged={isDragged}
      isOtherDragged={isOtherDragged}
      dragHandleProps={dragHandleProps}
      header={`${t('page')} ${index + 1}`}
      onMoveUp={handleMoveUp}
      onMoveDown={handleMoveDown}
      onDelete={handleDeletePage}
    >
      <FormItem label={t('pageType')} columns="editor">
        <Select
          value={page.type}
          options={PAGE_TYPES.map(pt => ({ value: pt, label: t(`pageType_${pt}`) }))}
          onChange={type => handlePageChange(page.key, { type })}
        />
      </FormItem>

      {(page.type === 'image' || page.type === 'image+text') && (
        <FormItem label={t('image')} columns="editor">
          <UrlInput
            value={page.image}
            allowedSourceTypes={IMAGE_SOURCE_TYPES}
            onChange={url => handlePageChange(page.key, { image: url })}
          />
        </FormItem>
      )}

      {page.type === 'image+text' && (
        <React.Fragment>
          <FormItem label={t('imagePosition')} columns="editor">
            <Select
              value={page.imagePosition ?? 'none'}
              options={['none', 'left', 'right'].map(pos => ({ value: pos, label: t(`imagePosition_${pos}`) }))}
              onChange={imagePosition => handlePageChange(page.key, { imagePosition })}
            />
          </FormItem>
          <FormItem label={t('imageSize')} columns="editor">
            <StepSlider
              min={10}
              step={5}
              max={100}
              marksStep={10}
              labelsStep={20}
              value={page.imageSize ?? 40}
              formatter={percentFormatter}
              onChange={value => handlePageChange(page.key, { imageSize: value })}
            />
          </FormItem>
        </React.Fragment>
      )}

      {page.type === 'text' && (
        <FormItem label={t('text')} columns="editor">
          <MarkdownInput
            value={page.text}
            renderAnchors
            onChange={e => handlePageChange(page.key, { text: e.target.value })}
          />
        </FormItem>
      )}

      {page.type === 'image+text' && (
        <FormItem label={<Info tooltip={t('imageTextInfo')}>{t('text')}</Info>} columns="editor">
          <MarkdownInput
            value={page.text}
            renderAnchors
            onChange={e => handlePageChange(page.key, { text: e.target.value })}
          />
        </FormItem>
      )}

      {page.type === 'abc' && (
        <React.Fragment>
          <FormItem label={t('abcCode')} columns="editor">
            <AbcInput
              value={page.text}
              debounced
              onChange={e => handlePageChange(page.key, { text: e.target.value })}
            />
          </FormItem>
          <FormItem label={<Info tooltip={t('abcTextInfo')}>{t('text')}</Info>} columns="editor">
            <MarkdownInput
              value={page.markdown ?? ''}
              renderAnchors
              onChange={e => handlePageChange(page.key, { markdown: e.target.value })}
            />
          </FormItem>
        </React.Fragment>
      )}
    </ItemPanel>
  );

  const dragAndDropPanelItems = pages.map((page, index) => ({
    key: page.key,
    render: ({ dragHandleProps, isDragged, isOtherDragged }) =>
      renderPageItemPanel({ page, index, dragHandleProps, isDragged, isOtherDragged })
  }));

  return (
    <div className="EP_Musikisum_Flipbook_Editor">
      <Form labelAlign="left">
        <FormItem label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>} columns="editor">
          <ObjectWidthSlider value={width} onChange={value => updateContent({ width: value })} />
        </FormItem>
        <FormItem label={t('height')} columns="editor">
          <StepSlider
            min={100}
            step={10}
            max={2000}
            marksStep={200}
            labelsStep={400}
            value={height}
            formatter={pxFormatter}
            onChange={value => updateContent({ height: value })}
          />
        </FormItem>
        <FormItem label={t('showCover')} columns="editor">
          <Checkbox checked={showCover} onChange={e => updateContent({ showCover: e.target.checked })} />
        </FormItem>
        {showCover ? (
          <React.Fragment>
            <FormItem label={t('coverTitle')} columns="editor">
              <MarkdownInput
                value={coverTitle}
                renderAnchors
                onChange={e => updateContent({ coverTitle: e.target.value })}
              />
            </FormItem>
            <FormItem label={t('coverSubtitle')} columns="editor">
              <MarkdownInput
                value={coverSubtitle}
                renderAnchors
                onChange={e => updateContent({ coverSubtitle: e.target.value })}
              />
            </FormItem>
            <FormItem label={t('coverEdition')} columns="editor">
              <MarkdownInput
                inline
                value={coverEdition}
                onChange={e => updateContent({ coverEdition: e.target.value })}
              />
            </FormItem>
          </React.Fragment>
        ) : null}
        <FormItem label={t('audioUrl')} columns="editor">
          <UrlInput
            value={audioUrl}
            allowedSourceTypes={AUDIO_SOURCE_TYPES}
            onChange={url => updateContent({ audioUrl: url, audioPlaybackRange: [0, 1] })}
          />
        </FormItem>
        {!!audioUrl && (
          <FormItem label={<Info tooltip={t('common:widthInfo')}>{t('audioWidth')}</Info>} columns="editor">
            <ObjectWidthSlider value={audioWidth} onChange={value => updateContent({ audioWidth: value })} />
          </FormItem>
        )}
        {!!audioUrl && (
          <FormItem label={t('audioPlaybackRange')} columns="editor">
            <MediaRangeSelector
              sourceUrl={audioUrl}
              range={audioPlaybackRange}
              onRangeChange={range => updateContent({ audioPlaybackRange: range })}
            />
          </FormItem>
        )}
        {!!(audioUrl && pages.length) && (
          <FormItem label={t('audioTimecodes')} columns="editor">
            <Button variant="outline" onClick={handleOpenTimecodeModal}>
              {t('editTimecodes')}
            </Button>
          </FormItem>
        )}
      </Form>

      <Modal
        title={t('editTimecodes')}
        open={timecodeModalOpen}
        onOk={handleSaveTimecodes}
        onCancel={() => setTimecodeModalOpen(false)}
      >
        <div className="EP_Musikisum_Flipbook_TimecodeModal flex flex-col gap-2 px-0 py-2">
          {pages.map((page, index) => (
            <div key={page.key} className="EP_Musikisum_Flipbook_TimecodeRow flex items-center gap-3">
              <span className="EP_Musikisum_Flipbook_TimecodeLabel min-w-[64px] text-[#555]">
                {t('page')} {index + 1}
              </span>
              <Input
                value={editingTimecodes[index] ?? ''}
                placeholder="0:00"
                onChange={e =>
                  setEditingTimecodes(prev => {
                    const next = [...prev];
                    next[index] = e.target.value;
                    return next;
                  })
                }
              />
            </div>
          ))}
        </div>
      </Modal>

      <div className="EP_Musikisum_Flipbook_EditorPreview">
        <div className="EP_Musikisum_Flipbook_EditorPreviewLabel">{t('preview')}</div>
        <div className="EP_Musikisum_Flipbook_EditorPreviewBook">
          <FlipbookPageFlip
            disablePortrait
            pages={pages}
            height={height}
            showCover={showCover}
            coverTitle={coverTitle}
            coverSubtitle={coverSubtitle}
            coverEdition={coverEdition}
          />
        </div>
      </div>

      <DragAndDropContainer
        droppableId={droppableIdRef.current}
        items={dragAndDropPanelItems}
        onItemMove={handleMovePage}
      />

      <div className="EP_Musikisum_Flipbook_AddButtons">
        {PAGE_TYPES.map(type => (
          <Button variant="outline" key={type} onClick={() => handleAddPage(type)}>
            <PlusIcon aria-label="plus" />
            {t(`addPage_${type}`)}
          </Button>
        ))}
      </div>
    </div>
  );
}

FlipbookEditor.propTypes = {
  ...sectionEditorProps
};
