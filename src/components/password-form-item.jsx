import React from 'react';
import PropTypes from 'prop-types';
import { Form } from 'antd';
import { Input } from './input.tsx';
import { useTranslation } from 'react-i18next';
import inputValidators from '../utils/input-validators.js';
import { EyeOffIcon, EyeIcon } from './icons/icons.tsx';
import { minUserPasswordLength } from '../domain/validation-constants.js';
import { noop } from '../utils/noop.ts';

const FormItem = Form.Item;
const { Password } = Input;

function PasswordFormItem({ name, label = null, skipLengthValidation = false, onPressEnter = noop, ...formItemProps }) {
  const { t } = useTranslation('passwordFormItem');

  const passwordValidationRules = [
    {
      required: true,
      message: t('enterPassword'),
      whitespace: true
    }
  ];

  if (!skipLengthValidation) {
    passwordValidationRules.push({
      validator: (_rule, value) => {
        return value && !inputValidators.isValidPassword(value)
          ? Promise.reject(new Error(t('passwordIsInvalid', { length: minUserPasswordLength })))
          : Promise.resolve();
      }
    });
  }

  const renderIcon = isVisible =>
    isVisible ? <EyeIcon aria-label="eye" /> : <EyeOffIcon aria-label="eye-invisible" />;

  return (
    <FormItem name={name} label={label || t('common:password')} rules={passwordValidationRules} {...formItemProps}>
      <Password iconRender={renderIcon} onPressEnter={onPressEnter} />
    </FormItem>
  );
}

PasswordFormItem.propTypes = {
  name: PropTypes.string.isRequired,
  label: PropTypes.string,
  skipLengthValidation: PropTypes.bool,
  onPressEnter: PropTypes.func
};

export default PasswordFormItem;
