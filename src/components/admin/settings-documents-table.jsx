import PropTypes from 'prop-types';
import React, { memo } from 'react';
import DeleteButton from '../delete-button.jsx';
import { useTranslation } from 'react-i18next';
import { PlusIcon } from '../icons/icons.tsx';
import { DataTable } from '../data-table.tsx';
import { Input } from '../input.tsx';
import { Button } from '../ui/button.tsx';
import DocumentSelector from '../document-selector.jsx';
import MoveUpIcon from '../icons/general/move-up-icon.jsx';
import MoveDownIcon from '../icons/general/move-down-icon.jsx';
import { settingsDocumentShape } from '../../ui/default-prop-types.js';
import { swapItemsAt, removeItemAt } from '../../utils/array-utils.js';
import { Form, FormItem } from '../form.tsx';

const hasValue = value => value && String(value).trim();

const getRequiredValidateStatus = value => (hasValue(value) ? '' : 'error');

const newLinkListItem = { linkTitle: '', documentId: '' };

const settingsDocumentsToLinkList = settingsDocuments => {
  return settingsDocuments.map((settingsDoc, index) => ({
    key: index.toString(),
    linkTitle: settingsDoc?.linkTitle || '',
    documentId: settingsDoc?.documentId || ''
  }));
};

function SettingsDocumentsTable({ settingsDocuments, onChange }) {
  const { t } = useTranslation('settingsDocumentsTable');

  const handleMoveClick = (index, offset) => {
    const linkList = settingsDocumentsToLinkList(settingsDocuments);
    onChange(swapItemsAt(linkList, index, index + offset));
  };

  const handleAddClick = () => {
    const linkList = settingsDocumentsToLinkList(settingsDocuments);
    onChange([...linkList, { ...newLinkListItem }]);
  };

  const handleDeleteClick = index => {
    const linkList = settingsDocumentsToLinkList(settingsDocuments);
    onChange(removeItemAt(linkList, index));
  };

  const handleChange = (index, key, value) => {
    const linkList = settingsDocumentsToLinkList(settingsDocuments);
    const updatedLinkList = linkList.map((item, idx) => (idx !== index ? item : { ...item, [key]: value }));
    onChange(updatedLinkList);
  };

  const renderRank = index => (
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

  const renderLinkTitle = (record, index) => (
    <FormItem status={getRequiredValidateStatus(record.linkTitle)} style={{ marginBottom: 0 }}>
      <Input value={record.linkTitle} onChange={event => handleChange(index, 'linkTitle', event.target.value)} />
    </FormItem>
  );

  const renderDocumentId = (record, index) => (
    <FormItem status={getRequiredValidateStatus(record.documentId)} style={{ marginBottom: 0 }}>
      <DocumentSelector documentId={record.documentId} onChange={value => handleChange(index, 'documentId', value)} />
    </FormItem>
  );

  const renderActions = index => <DeleteButton onClick={() => handleDeleteClick(index)} />;

  const renderActionsTitle = () => (
    <Button size="icon-sm" onClick={() => handleAddClick()}>
      <PlusIcon aria-label="plus" />
    </Button>
  );

  const columns = [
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

SettingsDocumentsTable.propTypes = {
  onChange: PropTypes.func.isRequired,
  settingsDocuments: PropTypes.arrayOf(settingsDocumentShape).isRequired
};

export default memo(SettingsDocumentsTable);
