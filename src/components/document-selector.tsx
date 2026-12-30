import { firstBy } from 'thenby';
import { Select } from './select.tsx';
import { Button } from './ui/button.tsx';
import { useTranslation } from 'react-i18next';
import React, { useEffect, useState } from 'react';
import { useSessionAwareApiClient } from '../ui/api-helper.js';
import DocumentApiClient from '../api-clients/document-api-client.js';
import { noop } from '../utils/noop.ts';
import { inputAndButtonClassName } from './utility-classes.ts';
import type { SelectOption } from './select.tsx';

const { Option } = Select;

type DocumentRef = { _id: string; title: string };

type DocumentOption = { key: string; value: string };

type DocumentSelectorProps = {
  documentId?: string | null;
  // Shows a button beside the field that reports the selected document
  useSelectButton?: boolean;
  selectButtonText?: string;
  onChange?: (documentId: string | null) => void;
  onTitleChange?: (title: string) => void;
  onSelectButtonClick?: (documentId: string) => void;
};

function DocumentSelector({
  documentId = null,
  useSelectButton = false,
  selectButtonText = '',
  onChange = noop,
  onTitleChange = noop,
  onSelectButtonClick = noop
}: DocumentSelectorProps) {
  const { t } = useTranslation('documentSelector');
  const documentApiClient = useSessionAwareApiClient(DocumentApiClient);

  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState<DocumentOption[]>([]);
  const [lastTitle, setLastTitle] = useState('');
  const [selectedOption, setSelectedOption] = useState<DocumentOption | null>(null);

  const updateOptions = (documents: DocumentRef[]) =>
    setOptions(
      documents.sort(firstBy(d => d.title, { ignoreCase: true })).map(doc => ({ key: doc._id, value: doc.title }))
    );

  const currentTitle = selectedOption?.value || '';

  useEffect(() => {
    if (currentTitle !== lastTitle) {
      setLastTitle(currentTitle);
      onTitleChange(currentTitle);
    }
  }, [lastTitle, currentTitle, onTitleChange]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: ESLint's exhaustive-deps counts functions without captured values as stable; Biome does not
  useEffect(() => {
    if (!documentId) {
      setOptions([]);
      setSelectedOption(null);
      return;
    }

    (async () => {
      setLoading(true);

      const { doc } = await documentApiClient.getDocument(documentId);
      const { documents } = await documentApiClient.getSearchableDocumentsTitles({ query: doc.title });

      updateOptions(documents);
      setSelectedOption({ key: doc._id, value: doc.title });
      setLoading(false);
    })();
  }, [documentId, documentApiClient]);

  const handleSearch = async (value: string) => {
    let documents: DocumentRef[] = [];

    if (value.length >= 3) {
      const response = await documentApiClient.getSearchableDocumentsTitles({ query: value });
      documents = response.documents;
    }

    updateOptions(documents);
    setSelectedOption(null);
    onChange(null);
  };

  const handleSelect = (newDocumentId: string, option: SelectOption) => {
    if (newDocumentId !== selectedOption?.key) {
      // Eliminate input text jump between select and re-render
      setSelectedOption({ key: newDocumentId, value: option.children as string });
      onChange(newDocumentId);
    }
  };

  const handleClear = () => {
    onChange(null);
  };

  const handleSelectButtonClick = () => {
    onSelectButtonClick((selectedOption as DocumentOption).key);
    setSelectedOption(null);
  };

  return (
    <div className={inputAndButtonClassName}>
      <Select
        showSearch
        className=""
        allowClear
        loading={loading}
        filterOption={false}
        value={selectedOption}
        onClear={handleClear}
        onSearch={handleSearch}
        onSelect={(value, option) => handleSelect(String(value), option)}
        notFoundContent={null}
        placeholder={t('searchPlaceholder')}
      >
        {options.map(option => (
          <Option key={option.key}>{option.value}</Option>
        ))}
      </Select>
      {!!useSelectButton && (
        <Button disabled={!selectedOption} onClick={handleSelectButtonClick}>
          {selectButtonText || t('common:select')}
        </Button>
      )}
    </div>
  );
}

export default DocumentSelector;
