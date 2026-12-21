import PropTypes from 'prop-types';
import UrlInput from '../url-input.jsx';
import { Modal } from '../modal.tsx';
import { requiredText } from '../form-schemas.ts';
import { submitForm, useAppForm } from '../form.tsx';
import { Input } from '../input.tsx';
import { useTranslation } from 'react-i18next';
import MarkdownInput from '../markdown-input.jsx';
import { useIsMounted } from '../../ui/hooks.js';
import React, { useEffect, useState } from 'react';
import { useService } from '../container-context.js';
import { maxDocumentCategoryNameLength } from '../../domain/validation-constants.js';
import { SAVE_DOCUMENT_CATEGORY_RESULT, SOURCE_TYPE } from '../../domain/constants.js';
import DocumentCategoryApiClient from '../../api-clients/document-category-api-client.js';
import { inputCountClassName, modalClassName, modalBodyClassName } from '../utility-classes.ts';

function DocumentCategoryMetadataModal({ isOpen, isEditing, initialDocumentCategory, onSave, onClose }) {
  const isMounted = useIsMounted();
  const { t } = useTranslation('documentCategoryMetadataModal');
  const documentCategoryApiClient = useService(DocumentCategoryApiClient);

  const [namesInUse, setNamesInUse] = useState([]);

  const form = useAppForm({
    defaultValues: {
      name: initialDocumentCategory.name,
      iconUrl: initialDocumentCategory.iconUrl,
      description: initialDocumentCategory.description
    },
    onSubmit: ({ value }) => handleModalFormFinish(value)
  });

  // Validated after the render that passes the new list to the field's rule (a timeout can run before it in React 19)
  useEffect(() => {
    if (namesInUse.length) {
      form.validateField('name', 'submit');
    }
  }, [namesInUse, form]);

  useEffect(() => {
    if (isOpen) {
      form.reset();
    }
  }, [form, isOpen]);

  const nameSchema = requiredText(t('nameRequired')).refine(
    value => value === '' || !namesInUse.includes(value.trim()),
    { message: t('nameIsInUse') }
  );

  const handleOk = () => {
    submitForm(form);
  };

  const handleCancel = () => {
    onClose();
  };

  const handleModalFormFinish = async ({ name, iconUrl, description }) => {
    const trimmedName = name.trim();
    const trimmedDescription = description.trim();

    const { result, documentCategory } = isEditing
      ? await documentCategoryApiClient.updateDocumentCategory({
          documentCategoryId: initialDocumentCategory._id,
          name: trimmedName,
          iconUrl,
          description: trimmedDescription
        })
      : await documentCategoryApiClient.createDocumentCategory({
          name: trimmedName,
          iconUrl,
          description: trimmedDescription
        });

    switch (result) {
      case SAVE_DOCUMENT_CATEGORY_RESULT.success:
        onSave(documentCategory);
        form.reset();
        return true;
      case SAVE_DOCUMENT_CATEGORY_RESULT.duplicateName:
        setNamesInUse(prevState => [...prevState, name.trim()]);
        return false;
      default:
        throw new Error(`Unknown result: ${result}`);
    }
  };

  const renderModalFormNameInputCount = ({ count, maxLength }) => {
    return <div className={inputCountClassName}>{`${count} / ${maxLength}`}</div>;
  };

  return (
    !!isMounted.current && (
      <Modal
        width="80%"
        forceRender
        open={isOpen}
        className={modalClassName}
        maskClosable={false}
        okText={isEditing ? t('common:save') : t('common:create')}
        cancelText={t('common:cancel')}
        title={isEditing ? t('modalEditTitle') : t('modalCreateTitle')}
        onOk={handleOk}
        onCancel={handleCancel}
      >
        <form.AppForm>
          <form.Form layout="vertical" className={modalBodyClassName}>
            <form.AppField name="name" validators={{ onChange: nameSchema }}>
              {field => (
                <field.FormItem label={t('common:name')} required>
                  <Input
                    maxLength={maxDocumentCategoryNameLength}
                    showCount={{ formatter: renderModalFormNameInputCount }}
                  />
                </field.FormItem>
              )}
            </form.AppField>
            <form.AppField name="iconUrl">
              {field => (
                <field.FormItem label={t('iconUrlLabel')}>
                  <UrlInput allowedSourceTypes={[SOURCE_TYPE.mediaLibrary, SOURCE_TYPE.wikimedia]} />
                </field.FormItem>
              )}
            </form.AppField>
            <form.AppField name="description">
              {field => (
                <field.FormItem label={t('common:description')}>
                  <MarkdownInput preview minRows={5} />
                </field.FormItem>
              )}
            </form.AppField>
          </form.Form>
        </form.AppForm>
      </Modal>
    )
  );
}

DocumentCategoryMetadataModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  isEditing: PropTypes.bool.isRequired,
  initialDocumentCategory: PropTypes.shape({
    _id: PropTypes.string,
    name: PropTypes.string.isRequired,
    iconUrl: PropTypes.string.isRequired,
    description: PropTypes.string.isRequired
  }).isRequired,
  onClose: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired
};

export default DocumentCategoryMetadataModal;
