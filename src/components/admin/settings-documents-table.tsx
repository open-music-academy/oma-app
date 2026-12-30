import type { SettingsDocument } from '../../ui/client-types.ts';
import React, { memo } from 'react';
import DeleteButton from '../delete-button.tsx';
import { useTranslation } from 'react-i18next';
import { IconPlus } from '../icons/icons.tsx';
import { DataTable, type DataTableColumn } from '../data-table.tsx';
import { Input } from '../input.tsx';
import { Button } from '../ui/button.tsx';
import DocumentSelector from '../document-selector.tsx';
import MoveUpIcon from '../icons/general/move-up-icon.tsx';
import MoveDownIcon from '../icons/general/move-down-icon.tsx';
import { swapItemsAt, removeItemAt } from '../../utils/array-utils.ts';
import { Form, FormItem } from '../form.tsx';

const hasValue = (value: string) => value && String(value).trim();

const getRequiredValidateStatus = (value: string) => (hasValue(value) ? '' : 'error');

const newLinkListItem = { linkTitle: '', documentId: '' };

const settingsDocumentsToLinkList = (settingsDocuments: SettingsDocument[]) => {
  return settingsDocuments.map((settingsDoc, index) => ({
    key: index.toString(),
    linkTitle: settingsDoc?.linkTitle || '',
    documentId: settingsDoc?.documentId || ''
  }));
};

type LinkListItem = ReturnType<typeof settingsDocumentsToLinkList>[number];

type SettingsDocumentsTableProps = {
  onChange: (settingsDocuments: SettingsDocument[]) => void;
  settingsDocuments: SettingsDocument[];
};

function SettingsDocumentsTable({ settingsDocuments, onChange }: SettingsDocumentsTableProps) {
  const { t } = useTranslation('settingsDocumentsTable');

  const handleMoveClick = (index: number, offset: number) => {
    const linkList = settingsDocumentsToLinkList(settingsDocuments);
    onChange(swapItemsAt(linkList, index, index + offset));
  };

  const handleAddClick = () => {
    const linkList = settingsDocumentsToLinkList(settingsDocuments);
    onChange([...linkList, { ...newLinkListItem }]);
  };

  const handleDeleteClick = (index: number) => {
    const linkList = settingsDocumentsToLinkList(settingsDocuments);
    onChange(removeItemAt(linkList, index));
  };

  const handleChange = (index: number, key: 'linkTitle' | 'documentId', value: string | null) => {
    const linkList = settingsDocumentsToLinkList(settingsDocuments);
    const updatedLinkList = linkList.map((item, idx) => (idx !== index ? item : { ...item, [key]: value! }));
    onChange(updatedLinkList);
  };

  const renderRank = (index: number) => (
    <span className="grid grid-flow-col gap-[3px]">
      <Button variant="outline" size="icon-sm" disabled={index === 0} onClick={() => handleMoveClick(index, -1)}>
        <MoveUpIcon />
      </Button>
      <Button
        variant="outline"
        size="icon-sm"
        disabled={index === settingsDocuments.length - 1}
        onClick={() => handleMoveClick(index, +1)}
      >
        <MoveDownIcon />
      </Button>
    </span>
  );

  const renderLinkTitle = (record: LinkListItem, index: number) => (
    <FormItem status={getRequiredValidateStatus(record.linkTitle)} style={{ marginBottom: 0 }}>
      <Input value={record.linkTitle} onChange={event => handleChange(index, 'linkTitle', event.target.value)} />
    </FormItem>
  );

  const renderDocumentId = (record: LinkListItem, index: number) => (
    <FormItem status={getRequiredValidateStatus(record.documentId)} style={{ marginBottom: 0 }}>
      <DocumentSelector documentId={record.documentId} onChange={value => handleChange(index, 'documentId', value)} />
    </FormItem>
  );

  const renderActions = (index: number) => <DeleteButton onClick={() => handleDeleteClick(index)} />;

  const renderActionsTitle = () => (
    <Button aria-label="Add" size="icon-sm" onClick={() => handleAddClick()}>
      <IconPlus />
    </Button>
  );

  const columns: DataTableColumn<LinkListItem>[] = [
    { id: 'rank', header: t('common:rank'), cell: ({ row }) => renderRank(row.index), meta: { width: '75px' } },
    { id: 'linkTitle', header: t('linkTitle'), cell: ({ row }) => renderLinkTitle(row.original, row.index) },
    {
      id: 'documentId',
      header: t('common:documentTitle'),
      cell: ({ row }) => renderDocumentId(row.original, row.index)
    },
    {
      id: 'actions',
      header: renderActionsTitle,
      cell: ({ row }) => renderActions(row.index),
      meta: { width: '40px' }
    }
  ];

  const data = settingsDocumentsToLinkList(settingsDocuments);

  return (
    <Form>
      <DataTable columns={columns} data={data} getRowId={item => item.key} fixedLayout />
    </Form>
  );
}

export default memo(SettingsDocumentsTable);
