import PropTypes from 'prop-types';
import React, { memo } from 'react';
import DeleteButton from '../delete-button.jsx';
import { useTranslation } from 'react-i18next';
import { PlusIcon } from '../icons/icons.tsx';
import { Form, Table } from 'antd';
import { Input } from '../input.tsx';
import { Button } from '../ui/button.tsx';
import DocumentSelector from '../document-selector.jsx';
import MoveUpIcon from '../icons/general/move-up-icon.jsx';
import MoveDownIcon from '../icons/general/move-down-icon.jsx';
import { settingsDocumentShape } from '../../ui/default-prop-types.js';
import { swapItemsAt, removeItemAt } from '../../utils/array-utils.js';

const FormItem = Form.Item;

const hasValue = value => value && String(value).trim();

const getRequiredValidateStatus = value => (hasValue(value) ? 'success' : 'error');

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

  const renderRank = (text, record, index) => (
    <span className="u-small-button-group">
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

  const renderLinkTitle = (text, record, index) => (
    <FormItem validateStatus={getRequiredValidateStatus(record.linkTitle)} style={{ marginBottom: 0 }}>
      <Input value={record.linkTitle} onChange={event => handleChange(index, 'linkTitle', event.target.value)} />
    </FormItem>
  );

  const renderDocumentId = (text, record, index) => (
    <FormItem validateStatus={getRequiredValidateStatus(record.documentId)} style={{ marginBottom: 0 }}>
      <DocumentSelector documentId={record.documentId} onChange={value => handleChange(index, 'documentId', value)} />
    </FormItem>
  );

  const renderActions = (text, record, index) => <DeleteButton onClick={() => handleDeleteClick(index)} />;

  const renderActionsTitle = () => (
    <Button size="icon-sm" onClick={() => handleAddClick()}>
      <PlusIcon aria-label="plus" />
    </Button>
  );

  const columns = [
    { title: t('common:rank'), key: 'rank', width: '75px', render: renderRank },
    { title: t('linkTitle'), key: 'linkTitle', dataIndex: 'linkTitle', render: renderLinkTitle },
    {
      title: t('common:documentTitle'),
      key: 'documentId',
      dataIndex: 'documentId',
      ellipsis: true,
      render: renderDocumentId
    },
    { title: renderActionsTitle, key: 'actions', width: '40px', render: renderActions }
  ];

  const data = settingsDocumentsToLinkList(settingsDocuments);

  return (
    <Form>
      <Table size="small" columns={columns} dataSource={data} pagination={false} bordered />
    </Form>
  );
}

SettingsDocumentsTable.propTypes = {
  onChange: PropTypes.func.isRequired,
  settingsDocuments: PropTypes.arrayOf(settingsDocumentShape).isRequired
};

export default memo(SettingsDocumentsTable);
