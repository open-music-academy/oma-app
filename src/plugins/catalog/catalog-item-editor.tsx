import { Radio } from '../../components/radio.tsx';
import { Button } from '../../components/ui/button.tsx';
import { useTranslation } from 'react-i18next';
import { LINK_SOURCE_TYPE } from './constants.ts';
import React, { Fragment, useState } from 'react';
import UrlInput from '../../components/url-input.tsx';
import { ensureIsExcluded } from '../../utils/array-utils.js';
import MarkdownInput from '../../components/markdown-input.tsx';
import DocumentSelector from '../../components/document-selector.tsx';
import { SOURCE_TYPE } from '../../domain/constants.js';
import { FormItem } from '../../components/form.tsx';
import { inputAndButtonClassName } from '../../components/utility-classes.ts';
import type { ChangeEvent } from 'react';
import type { RadioChangeEvent } from '../../components/radio.tsx';
import type { CatalogItem } from './catalog-utils.ts';

const RadioButton = Radio.Button;
const RadioGroup = Radio.Group;

type CatalogItemEditorProps = {
  item: CatalogItem;
  enableImageEditing: boolean;
  onChange: (item: CatalogItem) => void;
};

function CatalogItemEditor({ item, enableImageEditing, onChange }: CatalogItemEditorProps) {
  const { t } = useTranslation('catalog');
  const [currentDocumentTitle, setCurrentDocumentTitle] = useState('');

  const { title, link, image } = item;

  const triggerChange = (newItemContentValues: Partial<CatalogItem>) => {
    onChange({ ...item, ...newItemContentValues });
  };

  const handleInternalImageUrlChange = (value: string) => {
    triggerChange({ image: { ...image, sourceUrl: value } });
  };

  const handleTitleChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    triggerChange({ title: event.target.value });
  };

  const handleLinkSourceTypeChange = (event: RadioChangeEvent<CatalogItem['link']['sourceType']>) => {
    triggerChange({ link: { ...link, sourceType: event.target.value, sourceUrl: '', documentId: null } });
  };

  const handleLinkSourceUrlChange = (value: string) => {
    triggerChange({ link: { ...link, sourceUrl: value, documentId: null } });
  };

  const handleLinkDocumentIdChange = (value: string | null) => {
    triggerChange({ link: { ...link, sourceUrl: '', documentId: value } });
  };

  const handleDocumentTitleChange = (newDocumentTitle: string) => {
    setCurrentDocumentTitle(newDocumentTitle);
  };

  const handleAdoptDocumentTitle = () => {
    triggerChange({ title: currentDocumentTitle });
  };

  const handleOnLinkDescriptionChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    triggerChange({ link: { ...link, description: event.target.value } });
  };

  const allowedImageSourceTypes = ensureIsExcluded(Object.values(SOURCE_TYPE), SOURCE_TYPE.youtube);

  return (
    <Fragment>
      <FormItem label={t('common:title')} columns="editor">
        <MarkdownInput inline value={title} onChange={handleTitleChange} />
      </FormItem>
      <FormItem label={t('linkSourceType')} columns="editor">
        <RadioGroup value={link.sourceType} onChange={handleLinkSourceTypeChange}>
          <RadioButton value={LINK_SOURCE_TYPE.documentId}>{t('documentLink')}</RadioButton>
          <RadioButton value={LINK_SOURCE_TYPE.sourceUrl}>{t('link')}</RadioButton>
        </RadioGroup>
      </FormItem>
      {link.sourceType === LINK_SOURCE_TYPE.sourceUrl && (
        <FormItem label={t('linkSource')} columns="editor">
          <UrlInput value={link.sourceUrl} onChange={handleLinkSourceUrlChange} />
        </FormItem>
      )}
      {link.sourceType === LINK_SOURCE_TYPE.documentId && (
        <FormItem label={t('common:document')} columns="editor">
          <div className={inputAndButtonClassName}>
            <DocumentSelector
              documentId={link.documentId}
              onChange={handleLinkDocumentIdChange}
              onTitleChange={handleDocumentTitleChange}
            />
            <Button
              disabled={!currentDocumentTitle || currentDocumentTitle === title}
              onClick={handleAdoptDocumentTitle}
            >
              {t('adoptDocumentTitle')}
            </Button>
          </div>
        </FormItem>
      )}
      {!!enableImageEditing && (
        <FormItem columns="editor" label={t('common:imageSource')}>
          <UrlInput
            value={image.sourceUrl}
            onChange={handleInternalImageUrlChange}
            allowedSourceTypes={allowedImageSourceTypes}
          />
        </FormItem>
      )}
      <FormItem columns="editor" label={t('common:description')}>
        <MarkdownInput debounced minRows={3} value={link.description} onChange={handleOnLinkDescriptionChange} />
      </FormItem>
    </Fragment>
  );
}

export default CatalogItemEditor;
