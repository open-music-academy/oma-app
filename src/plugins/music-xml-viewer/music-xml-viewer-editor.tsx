import React from 'react';
import Info from '../../components/info.tsx';
import { useTranslation } from 'react-i18next';
import UrlInput from '../../components/url-input.tsx';
import StepSlider from '../../components/step-slider.tsx';
import MarkdownInput from '../../components/markdown-input.tsx';
import { ensureAreExcluded } from '../../utils/array-utils.ts';
import { MAX_ZOOM_VALUE, MIN_ZOOM_VALUE } from './constants.ts';
import ObjectWidthSlider from '../../components/object-width-slider.tsx';
import { usePercentageFormat } from '../../components/locale-context.tsx';
import { SOURCE_TYPE } from '../../domain/constants.ts';
import { Form, FormItem } from '../../components/form.tsx';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { MusicXmlViewerContent } from './music-xml-viewer-info.tsx';
import type { ChangeEvent } from 'react';

function MusicXmlViewerEditor({ content, onContentChanged }: SectionEditorProps<MusicXmlViewerContent>) {
  const { t } = useTranslation('musicXmlViewer');
  const percentageFormatter = usePercentageFormat();

  const { sourceUrl, zoom, width, caption } = content;

  const triggerContentChanged = (newContentValues: Partial<MusicXmlViewerContent>) => {
    onContentChanged({ ...content, ...newContentValues });
  };

  const handleSourceUrlChange = (value: string) => {
    triggerContentChanged({ sourceUrl: value });
  };

  const handleZoomChange = (newValue: number) => {
    triggerContentChanged({ zoom: newValue });
  };

  const handleWidthChange = (newValue: number) => {
    triggerContentChanged({ width: newValue });
  };

  const handleCaptionChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    triggerContentChanged({ caption: event.target.value });
  };

  const allowedSourceTypes = ensureAreExcluded(Object.values(SOURCE_TYPE), [
    SOURCE_TYPE.youtube,
    SOURCE_TYPE.wikimedia
  ]);

  return (
    <div>
      <Form layout="horizontal" labelAlign="left">
        <FormItem columns="editor" label={t('common:url')}>
          <UrlInput value={sourceUrl} onChange={handleSourceUrlChange} allowedSourceTypes={allowedSourceTypes} />
        </FormItem>
        <FormItem label={t('common:caption')} columns="editor">
          <MarkdownInput inline value={caption} onChange={handleCaptionChange} />
        </FormItem>
        <FormItem label={t('zoom')} columns="editor">
          <StepSlider
            step={0.05}
            value={zoom}
            marksStep={0.05}
            labelsStep={0.25}
            min={MIN_ZOOM_VALUE}
            max={MAX_ZOOM_VALUE}
            onChange={handleZoomChange}
            formatter={percentageFormatter}
          />
        </FormItem>
        <FormItem label={<Info tooltip={t('common:widthInfo')}>{t('common:width')}</Info>} columns="editor">
          <ObjectWidthSlider value={width} onChange={handleWidthChange} />
        </FormItem>
      </Form>
    </div>
  );
}

export default MusicXmlViewerEditor;
