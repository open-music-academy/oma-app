import type { ChangeEvent } from 'react';
import type { AnyAppForm } from './form.tsx';
import React from 'react';
import { Input } from './input.tsx';
import { useTranslation } from 'react-i18next';
import { emailAddress } from './form-schemas.ts';

const normalizeEmail = (value: unknown) => (value as string | undefined)?.toLowerCase();

const NO_EMAILS: string[] = [];

// Keeps the caret where it was: the value is lower-cased on every change, which puts the caret at the end
const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
  const element = event.target;
  const caret = element.selectionStart;
  window.requestAnimationFrame(() => {
    element.selectionStart = caret;
    element.selectionEnd = caret;
  });
};

// The email field of a form made with `useAppForm`: required, a valid address, none of `emailsInUse` (lower case),
// stored in lower case. `validateOn` is the event that validates it (TanStack's validator key).
type EmailFieldProps = {
  form: AnyAppForm;
  name: string;
  readOnly?: boolean;
  emailsInUse?: string[];
  validateOn?: 'onChange' | 'onBlur' | 'onSubmit';
  className?: string;
};

function EmailField({
  form,
  name,
  readOnly = false,
  emailsInUse = NO_EMAILS,
  validateOn = 'onChange',
  className
}: EmailFieldProps) {
  const { t } = useTranslation('emailFormItem');

  const schema = emailAddress({
    requiredMessage: t('common:enterEmail'),
    invalidMessage: t('common:emailIsInvalid'),
    emailsInUse,
    inUseMessage: t('emailIsInUse')
  });

  return (
    <form.AppField name={name} validators={{ [validateOn]: schema }}>
      {field => (
        <field.FormItem label={t('common:emailAddress')} required normalize={normalizeEmail} className={className}>
          <Input onChange={handleChange} readOnly={readOnly} />
        </field.FormItem>
      )}
    </form.AppField>
  );
}

export default EmailField;
