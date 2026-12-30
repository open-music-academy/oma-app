import type { ClientDocumentCategory } from '../../ui/client-types.ts';
import UrlInput from '../url-input.tsx';
import { Modal } from '../modal.tsx';
import { requiredText } from '../form-schemas.ts';
import { submitForm, useAppForm } from '../form.tsx';
import { Input } from '../input.tsx';
import { useTranslation } from 'react-i18next';
import MarkdownInput from '../markdown-input.tsx';
import { useIsMounted } from '../../ui/hooks.ts';
import React, { useEffect, useState } from 'react';
import { useService } from '../container-context.ts';
import { maxDocumentCategoryNameLength } from '../../domain/validation-constants.ts';
import { SAVE_DOCUMENT_CATEGORY_RESULT, SOURCE_TYPE } from '../../domain/constants.ts';
import DocumentCategoryApiClient from '../../api-clients/document-category-api-client.ts';
import { inputCountClassName, modalClassName, modalBodyClassName } from '../utility-classes.ts';

type DocumentCategoryMetadataModalProps = {
  isOpen: boolean;
  isEditing: boolean;
  initialDocumentCategory: Pick<ClientDocumentCategory, 'name' | 'iconUrl' | 'description'> & { _id?: string };
  onClose: () => void;
  onSave: (documentCategory: ClientDocumentCategory) => void;
};

function DocumentCategoryMetadataModal({
  isOpen,
  isEditing,
  initialDocumentCategory,
  onSave,
  onClose
}: DocumentCategoryMetadataModalProps) {
  const isMounted = useIsMounted();
  const { t } = useTranslation('documentCategoryMetadataModal');
  const documentCategoryApiClient = useService(DocumentCategoryApiClient);

  const [namesInUse, setNamesInUse] = useState<string[]>([]);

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

  const handleModalFormFinish = async ({
    name,
    iconUrl,
    description
  }: Pick<ClientDocumentCategory, 'name' | 'iconUrl' | 'description'>) => {
    const trimmedName = name.trim();
    const trimmedDescription = description.trim();

    const { result, documentCategory } = isEditing
      ? await documentCategoryApiClient.updateDocumentCategory({
          documentCategoryId: initialDocumentCategory._id!,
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

  const renderModalFormNameInputCount = ({ count, maxLength }: { count: number; maxLength?: number }) => {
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

export default DocumentCategoryMetadataModal;
