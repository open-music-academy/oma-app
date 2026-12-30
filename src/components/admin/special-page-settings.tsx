import type { UiLanguage } from '../../resources/ui-language.ts';
import type { SettingsDocument } from '../../ui/client-types.ts';
import React, { memo } from 'react';
import { DataTable, type DataTableColumn } from '../data-table.tsx';
import { Input } from '../input.tsx';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../locale-context.tsx';
import DocumentSelector from '../document-selector.tsx';
import LanguageIcon from '../localization/language-icon.tsx';
import { Form, FormItem } from '../form.tsx';

const settingsToPageList = (
  supportedUiLanguages: readonly UiLanguage[],
  settings: Record<string, SettingsDocument> = {}
) => {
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

type PageListItem = ReturnType<typeof settingsToPageList>[number];

const pageListToSettings = (pageList: { language: string; linkTitle: string; documentId: string }[]) => {
  return pageList.reduce<Record<string, SettingsDocument>>((map, item) => {
    map[item.language] = {
      linkTitle: item.linkTitle,
      documentId: item.documentId
    };
    return map;
  }, {});
};

const DEFAULT_SPECIAL_PAGE_SETTINGS_SETTINGS = {};

type SpecialPageSettingsProps = {
  onChange: (settings: Record<string, SettingsDocument>) => void;
  settings?: Record<string, SettingsDocument>;
};

function SpecialPageSettings({
  settings = DEFAULT_SPECIAL_PAGE_SETTINGS_SETTINGS,
  onChange
}: SpecialPageSettingsProps) {
  const { t } = useTranslation('specialPageSettings');
  const { supportedUiLanguages } = useLocale();

  const handleChange = (index: number, key: 'linkTitle' | 'documentId', value: string | null) => {
    const pageList = settingsToPageList(supportedUiLanguages, settings);
    const updatedPageList = pageList.map((item, idx) => (idx !== index ? item : { ...item, [key]: value! }));
    onChange(pageListToSettings(updatedPageList));
  };

  const renderLanguage = (record: PageListItem) => <LanguageIcon language={record.language} />;

  const renderLinkTitle = (record: PageListItem, index: number) => (
    <FormItem style={{ marginBottom: 0 }}>
      <Input value={record.linkTitle} onChange={event => handleChange(index, 'linkTitle', event.target.value)} />
    </FormItem>
  );

  const renderDocumentId = (record: PageListItem, index: number) => (
    <FormItem style={{ marginBottom: 0 }}>
      <DocumentSelector documentId={record.documentId} onChange={value => handleChange(index, 'documentId', value)} />
    </FormItem>
  );

  const columns: DataTableColumn<PageListItem>[] = [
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

export default memo(SpecialPageSettings);
