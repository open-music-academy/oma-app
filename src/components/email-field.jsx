import React from 'react';
import PropTypes from 'prop-types';
import { Input } from './input.tsx';
import { useTranslation } from 'react-i18next';
import { emailAddress } from './form-schemas.ts';

const normalizeEmail = value => value?.toLowerCase();

const NO_EMAILS = [];

// Keeps the caret where it was: the value is lower-cased on every change, which puts the caret at the end
const handleChange = event => {
  const element = event.target;
  const caret = element.selectionStart;
  window.requestAnimationFrame(() => {
    element.selectionStart = caret;
    element.selectionEnd = caret;
  });
};

// The email field of a form made with `useAppForm`: required, a valid address, none of `emailsInUse` (lower case),
// stored in lower case. `validateOn` is the event that validates it (TanStack's validator key).
function EmailField({ form, name, readOnly = false, emailsInUse = NO_EMAILS, validateOn = 'onChange', className }) {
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

EmailField.propTypes = {
  form: PropTypes.object.isRequired,
  name: PropTypes.string.isRequired,
  readOnly: PropTypes.bool,
  emailsInUse: PropTypes.arrayOf(PropTypes.string),
  validateOn: PropTypes.oneOf(['onChange', 'onBlur', 'onSubmit']),
  className: PropTypes.string
};

export default EmailField;
