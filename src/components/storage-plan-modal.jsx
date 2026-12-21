import PropTypes from 'prop-types';
import ByteInput from './byte-input.jsx';
import React, { useEffect } from 'react';
import { Modal } from './modal.tsx';
import { Input } from './input.tsx';
import { requiredText } from './form-schemas.ts';
import { submitForm, useAppForm } from './form.tsx';
import { useIsMounted } from '../ui/hooks.js';
import { useTranslation } from 'react-i18next';
import { storagePlanShape } from '../ui/default-prop-types.js';
import { modalBodyClassName, modalClassName } from './utility-classes.ts';

const DEFAULT_STORAGE_PLAN_MODAL_STORAGE_PLAN_NAMES_IN_USE = [];

function StoragePlanModal({
  isOpen,
  isLoading,
  storagePlan = null,
  storagePlanNamesInUse = DEFAULT_STORAGE_PLAN_MODAL_STORAGE_PLAN_NAMES_IN_USE,
  onOk,
  onCancel
}) {
  const isMounted = useIsMounted();
  const { t } = useTranslation('storagePlanModal');

  const nameSchema = requiredText(t('nameRequired')).refine(
    value => value === '' || !storagePlanNamesInUse.includes(value),
    { message: t('storagePlanNameIsInUse') }
  );

  // antd's `{ type: 'number', min: 0, max: Number.MAX_SAFE_INTEGER }`: no value, or a number in the range
  const validateMaxBytes = ({ value }) =>
    value === undefined
    || value === null
    || (typeof value === 'number' && !Number.isNaN(value) && value >= 0 && value <= Number.MAX_SAFE_INTEGER)
      ? undefined
      : t('numberTooSmallOrTooBig');

  const initialValues = {
    _id: storagePlan?._id || '',
    name: storagePlan?.name || t('newStoragePlan'),
    maxBytes: storagePlan?.maxBytes ?? 100 * 1000 * 1000
  };

  const form = useAppForm({
    formId: 'storage-plan-form',
    defaultValues: initialValues,
    onSubmit: ({ value }) => onOk(value)
  });

  useEffect(() => {
    if (isOpen) {
      form.reset();
    }
  }, [isOpen, form]);

  const handleOk = () => {
    submitForm(form);
  };

  return (
    !!isMounted.current && (
      <Modal
        title={storagePlan?._id ? t('editStoragePlan') : t('newStoragePlan')}
        className={modalClassName}
        open={isOpen}
        onOk={handleOk}
        onCancel={onCancel}
        maskClosable={false}
        okButtonProps={{ loading: isLoading }}
        forceRender
      >
        <form.AppForm>
          <form.Form layout="vertical" className={modalBodyClassName}>
            <form.AppField name="name" validators={{ onChange: nameSchema }}>
              {field => (
                <field.FormItem label={t('common:name')} required>
                  <Input />
                </field.FormItem>
              )}
            </form.AppField>
            <form.AppField name="maxBytes" validators={{ onChange: validateMaxBytes }}>
              {field => (
                <field.FormItem label={t('common:capacity')}>
                  <ByteInput />
                </field.FormItem>
              )}
            </form.AppField>
          </form.Form>
        </form.AppForm>
      </Modal>
    )
  );
}

StoragePlanModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  isLoading: PropTypes.bool.isRequired,
  onCancel: PropTypes.func.isRequired,
  onOk: PropTypes.func.isRequired,
  storagePlan: storagePlanShape,
  storagePlanNamesInUse: PropTypes.arrayOf(PropTypes.string)
};

export default StoragePlanModal;
