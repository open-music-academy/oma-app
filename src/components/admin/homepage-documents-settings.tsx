import React, { memo } from 'react';
import { Button } from '../ui/button.tsx';
import DeleteButton from '../delete-button.tsx';
import { useTranslation } from 'react-i18next';
import { IconPlus } from '../icons/icons.tsx';
import DocumentSelector from '../document-selector.tsx';
import { removeItemAt, replaceItemAt } from '../../utils/array-utils.ts';
import { Form, FormItem } from '../form.tsx';
import { inputAndButtonClassName } from '../utility-classes.ts';

const MAX_DOCUMENTS_COUNT = 10;

const hasValue = (value: string) => value && String(value).trim();

const getRequiredValidateStatus = (value: string) => (hasValue(value) ? '' : 'error');

const DEFAULT_HOMEPAGE_DOCUMENTS_SETTINGS_DOCUMENT_IDS: string[] = [];

type HomepageDocumentsSettingsProps = {
  documentIds?: string[];
  onChange: (documentIds: string[]) => void;
};

function HomepageDocumentsSettings({
  documentIds = DEFAULT_HOMEPAGE_DOCUMENTS_SETTINGS_DOCUMENT_IDS,
  onChange
}: HomepageDocumentsSettingsProps) {
  const { t } = useTranslation('homepageDocumentsSettings');

  const handleAddClick = () => {
    onChange([...documentIds, '']);
  };

  const handleDeleteClick = (index: number) => {
    onChange(removeItemAt(documentIds, index));
  };

  const handleDocumentIdChange = (index: number, value: string | null) => {
    const updatedDocumentIds = replaceItemAt(documentIds, value!, index);
    onChange(updatedDocumentIds);
  };

  return (
    <Form>
      <div className="grid grid-flow-row gap-[15px]">
        {documentIds.map((documentId, index) => (
          <FormItem key={index} status={getRequiredValidateStatus(documentId)} style={{ marginBottom: 0 }}>
            <div className={inputAndButtonClassName}>
              <DocumentSelector documentId={documentId} onChange={value => handleDocumentIdChange(index, value)} />
              <DeleteButton onClick={() => handleDeleteClick(index)} />
            </div>
          </FormItem>
        ))}
        <div className="flex items-center">
          <Button disabled={documentIds.length === MAX_DOCUMENTS_COUNT} onClick={() => handleAddClick()}>
            <IconPlus />
            {t('common:addDocument')}
          </Button>
        </div>
      </div>
    </Form>
  );
}

export default memo(HomepageDocumentsSettings);
