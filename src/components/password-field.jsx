import React from 'react';
import PropTypes from 'prop-types';
import { Input } from './input.tsx';
import { useTranslation } from 'react-i18next';
import { userPassword } from './form-schemas.ts';
import { IconEyeOff, IconEye } from './icons/icons.tsx';
import { minUserPasswordLength } from '../domain/validation-constants.js';
import { noop } from '../utils/noop.ts';

const renderIcon = isVisible =>
  isVisible ? <IconEye aria-label="Hide password" /> : <IconEyeOff aria-label="Show password" />;

// The password field of a form made with `useAppForm`: required, and unless `skipLengthValidation` is set, a valid
// new password (length and pattern). `validateOn` is the event that validates it (TanStack's validator key).
function PasswordField({
  form,
  name,
  label = null,
  skipLengthValidation = false,
  validateOn = 'onChange',
  onPressEnter = noop
}) {
  const { t } = useTranslation('passwordFormItem');

  const schema = userPassword({
    requiredMessage: t('enterPassword'),
    invalidMessage: skipLengthValidation ? null : t('passwordIsInvalid', { length: minUserPasswordLength })
  });

  return (
    <form.AppField name={name} validators={{ [validateOn]: schema }}>
      {field => (
        <field.FormItem label={label || t('common:password')} required>
          <Input.Password iconRender={renderIcon} onPressEnter={onPressEnter} />
        </field.FormItem>
      )}
    </form.AppField>
  );
}

PasswordField.propTypes = {
  form: PropTypes.object.isRequired,
  name: PropTypes.string.isRequired,
  label: PropTypes.string,
  skipLengthValidation: PropTypes.bool,
  validateOn: PropTypes.oneOf(['onChange', 'onBlur', 'onSubmit']),
  onPressEnter: PropTypes.func
};

export default PasswordField;
