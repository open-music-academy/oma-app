import PropTypes from 'prop-types';
import React, { memo } from 'react';
import { DataTable } from '../data-table.tsx';
import { Input } from '../input.tsx';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../locale-context.jsx';
import DocumentSelector from '../document-selector.jsx';
import LanguageIcon from '../localization/language-icon.jsx';
import { settingsDocumentShape } from '../../ui/default-prop-types.js';
import { Form, FormItem } from '../form.tsx';

const settingsToPageList = (supportedUiLanguages, settings = {}) => {
  return supportedUiLanguages.map(uiLanguage => {
    const setting = settings[uiLanguage];
    return {
      key: uiLanguage,
      language: uiLanguage,
      linkTitle: setting?.linkTitle || '',
      documentId: setting?.documentId || ''
    };
  });
};

const pageListToSettings = pageList => {
  return pageList.reduce((map, item) => {
    map[item.language] = {
      linkTitle: item.linkTitle,
      documentId: item.documentId
    };
    return map;
  }, {});
};

const DEFAULT_SPECIAL_PAGE_SETTINGS_SETTINGS = {};

function SpecialPageSettings({ settings = DEFAULT_SPECIAL_PAGE_SETTINGS_SETTINGS, onChange }) {
  const { t } = useTranslation('specialPageSettings');
  const { supportedUiLanguages } = useLocale();

  const handleChange = (index, key, value) => {
    const pageList = settingsToPageList(supportedUiLanguages, settings);
    const updatedPageList = pageList.map((item, idx) => (idx !== index ? item : { ...item, [key]: value }));
    onChange(pageListToSettings(updatedPageList));
  };

  const renderLanguage = record => <LanguageIcon language={record.language} />;

  const renderLinkTitle = (record, index) => (
    <FormItem style={{ marginBottom: 0 }}>
      <Input value={record.linkTitle} onChange={event => handleChange(index, 'linkTitle', event.target.value)} />
    </FormItem>
  );

  const renderDocumentId = (record, index) => (
    <FormItem style={{ marginBottom: 0 }}>
      <DocumentSelector documentId={record.documentId} onChange={value => handleChange(index, 'documentId', value)} />
    </FormItem>
  );

  const columns = [
    {
      id: 'language',
      header: t('common:language'),
      cell: ({ row }) => renderLanguage(row.original),
      meta: { width: '100px' }
    },
    { id: 'linkTitle', header: t('linkTitle'), cell: ({ row }) => renderLinkTitle(row.original, row.index) },
    {
      id: 'documentId',
      header: t('common:documentTitle'),
      cell: ({ row }) => renderDocumentId(row.original, row.index)
    }
  ];

  const data = settingsToPageList(supportedUiLanguages, settings);

  return (
    <Form>
      <DataTable columns={columns} data={data} getRowId={item => item.key} fixedLayout />
    </Form>
  );
}

SpecialPageSettings.propTypes = {
  onChange: PropTypes.func.isRequired,
  settings: PropTypes.objectOf(settingsDocumentShape)
};

export default memo(SpecialPageSettings);
