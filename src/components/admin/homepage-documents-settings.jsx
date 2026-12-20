import PropTypes from 'prop-types';
import React, { memo } from 'react';
import { Form, Button } from 'antd';
import DeleteButton from '../delete-button.jsx';
import { useTranslation } from 'react-i18next';
import { PlusIcon } from '../icons/icons.tsx';
import DocumentSelector from '../document-selector.jsx';
import { removeItemAt, replaceItemAt } from '../../utils/array-utils.js';

const FormItem = Form.Item;

const MAX_DOCUMENTS_COUNT = 10;

const hasValue = value => value && String(value).trim();

const getRequiredValidateStatus = value => (hasValue(value) ? 'success' : 'error');

const DEFAULT_HOMEPAGE_DOCUMENTS_SETTINGS_DOCUMENT_IDS = [];

function HomepageDocumentsSettings({ documentIds = DEFAULT_HOMEPAGE_DOCUMENTS_SETTINGS_DOCUMENT_IDS, onChange }) {
  const { t } = useTranslation('homepageDocumentsSettings');

  const handleAddClick = () => {
    onChange([...documentIds, '']);
  };

  const handleDeleteClick = index => {
    onChange(removeItemAt(documentIds, index));
  };

  const handleDocumentIdChange = (index, value) => {
    const updatedDocumentIds = replaceItemAt(documentIds, value, index);
    onChange(updatedDocumentIds);
  };

  return (
    <Form>
      <div className="u-list">
        {documentIds.map((documentId, index) => (
          <FormItem key={index} validateStatus={getRequiredValidateStatus(documentId)} style={{ marginBottom: 0 }}>
            <div className="u-input-and-button">
              <DocumentSelector documentId={documentId} onChange={value => handleDocumentIdChange(index, value)} />
              <DeleteButton onClick={() => handleDeleteClick(index)} />
            </div>
          </FormItem>
        ))}
        <div className="u-button">
          <Button
            type="primary"
            icon={<PlusIcon aria-label="plus" />}
            disabled={documentIds.length === MAX_DOCUMENTS_COUNT}
            onClick={() => handleAddClick()}
          >
            {t('common:addDocument')}
          </Button>
        </div>
      </div>
    </Form>
  );
}

HomepageDocumentsSettings.propTypes = {
  documentIds: PropTypes.arrayOf(PropTypes.string),
  onChange: PropTypes.func.isRequired
};

export default memo(HomepageDocumentsSettings);
