import type { AnyAppForm } from './form.tsx';
import React from 'react';
import { Input } from './input.tsx';
import { useTranslation } from 'react-i18next';
import { userPassword } from './form-schemas.ts';
import { IconEyeOff, IconEye } from './icons/icons.tsx';
import { minUserPasswordLength } from '../domain/validation-constants.ts';
import { noop } from '../utils/noop.ts';

const renderIcon = (isVisible: boolean) =>
  isVisible ? <IconEye aria-label="Hide password" /> : <IconEyeOff aria-label="Show password" />;

// The password field of a form made with `useAppForm`: required, and unless `skipLengthValidation` is set, a valid
// new password (length and pattern). `validateOn` is the event that validates it (TanStack's validator key).
type PasswordFieldProps = {
  form: AnyAppForm;
  name: string;
  label?: string | null;
  skipLengthValidation?: boolean;
  validateOn?: 'onChange' | 'onBlur' | 'onSubmit';
  onPressEnter?: () => void;
};

function PasswordField({
  form,
  name,
  label = null,
  skipLengthValidation = false,
  validateOn = 'onChange',
  onPressEnter = noop
}: PasswordFieldProps) {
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

export default PasswordField;
