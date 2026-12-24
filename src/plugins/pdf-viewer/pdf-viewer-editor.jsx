import React from 'react';
import Info from '../../components/info.jsx';
import { useTranslation } from 'react-i18next';
import { InputNumber } from '../../components/input-number.tsx';
import { Switch } from '../../components/switch.tsx';
import UrlInput from '../../components/url-input.tsx';
import MarkdownInput from '../../components/markdown-input.tsx';
import { ensureAreExcluded } from '../../utils/array-utils.js';
import { sectionEditorProps } from '../../ui/default-prop-types.js';
import ObjectWidthSlider from '../../components/object-width-slider.jsx';
import { SOURCE_TYPE } from '../../domain/constants.js';
import { Form, FormItem } from '../../components/form.tsx';

function PdfViewerEditor({ content, onContentChanged }) {
  const { t } = useTranslation('pdfViewer');

  const { sourceUrl, initialPageNumber, showTextOverlay, width, caption } = content;

  const triggerContentChanged = newContentValues => {
    onContentChanged({ ...content, ...newContentValues });
  };

  const handleSourceUrlChange = value => {
    triggerContentChanged({ sourceUrl: value, initialPageNumber: 1 });
  };

  const handleInitialPageNumberChange = newInitialPageNumber => {
    triggerContentChanged({ initialPageNumber: newInitialPageNumber });
  };

  const handleShowTextOverlayChange = newShowTextOverlay => {
    triggerContentChanged({ showTextOverlay: newShowTextOverlay });
  };

  const handleWidthChange = newValue => {
    triggerContentChanged({ width: newValue });
  };

  const handleCaptionChange = event => {
    triggerContentChanged({ caption: event.target.value });
  };

  const allowedSourceTypes = ensureAreExcluded(Object.values(SOURCE_TYPE), [
    SOURCE_TYPE.youtube,
    SOURCE_TYPE.wikimedia
  ]);

  return (
    <div className="PdfViewerEditor">
      <Form layout="horizontal" labelAlign="left">
        <FormItem columns="editor" label={t('common:url')}>
          <UrlInput value={sourceUrl} onChange={handleSourceUrlChange} allowedSourceTypes={allowedSourceTypes} />
        </FormItem>
        <FormItem label={t('initialPageNumber')} columns="editor">
          <InputNumber min={1} step={1} value={initialPageNumber} onChange={handleInitialPageNumberChange} />
        </FormItem>
        <FormItem label={<Info tooltip={t('showTextOverlayInfo')}>{t('showTextOverlay')}</Info>} columns="editor">
          <Switch size="small" checked={showTextOverlay} onChange={handleShowTextOverlayChange} />
        </FormItem>
        <FormItem label={t('common:caption')} columns="editor">
          <MarkdownInput inline value={caption} onChange={handleCaptionChange} />
        </FormItem>
        <FormItem label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>} columns="editor">
          <ObjectWidthSlider value={width} onChange={handleWidthChange} />
        </FormItem>
      </Form>
    </div>
  );
}

PdfViewerEditor.propTypes = {
  ...sectionEditorProps
};

export default PdfViewerEditor;
