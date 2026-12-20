import React from 'react';
import PropTypes from 'prop-types';
import { Form } from 'antd';
import { Input } from './input.tsx';
import { useTranslation } from 'react-i18next';

const FormItem = Form.Item;

const normalizeEmail = value => value?.toLowerCase();

const DEFAULT_EMAIL_FORM_ITEM_EMAILS_IN_USE = [];

function EmailFormItem({ name, email = '', emailsInUse = DEFAULT_EMAIL_FORM_ITEM_EMAILS_IN_USE, ...formItemProps }) {
  const { t } = useTranslation('emailFormItem');

  const handleOnChange = event => {
    const element = event.target;
    const caret = element.selectionStart;
    window.requestAnimationFrame(() => {
      element.selectionStart = caret;
      element.selectionEnd = caret;
    });
  };

  const validationRules = [
    {
      required: true,
      message: t('common:enterEmail'),
      whitespace: true
    },
    {
      type: 'email',
      message: t('common:emailIsInvalid')
    },
    {
      validator: (_rule, value) => {
        return value && emailsInUse.includes(normalizeEmail(value))
          ? Promise.reject(new Error(t('emailIsInUse')))
          : Promise.resolve();
      }
    }
  ];

  return (
    <FormItem
      name={name}
      initialValue={email}
      label={t('common:emailAddress')}
      rules={validationRules}
      normalize={normalizeEmail}
      {...formItemProps}
    >
      <Input onChange={handleOnChange} readOnly={!!email} />
    </FormItem>
  );
}

EmailFormItem.propTypes = {
  email: PropTypes.string,
  emailsInUse: PropTypes.array,
  name: PropTypes.string.isRequired
};

export default EmailFormItem;
