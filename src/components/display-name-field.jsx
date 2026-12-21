import React from 'react';
import PropTypes from 'prop-types';
import { Input } from './input.tsx';
import { useTranslation } from 'react-i18next';
import { displayName } from './form-schemas.ts';
import { minUserDisplayNameLength, maxUserDisplayNameLength } from '../domain/validation-constants.js';
import { inputCountClassName } from './utility-classes.ts';

const renderInputCount = ({ count, maxLength }) => (
  <div className={inputCountClassName}>{`${count} / ${maxLength}`}</div>
);

// The display name field of a form made with `useAppForm`: required, with the minimum length. `validateOn` is the
// event that validates it (TanStack's validator key).
function DisplayNameField({ form, name, validateOn = 'onChange', className }) {
  const { t } = useTranslation('displayNameFormItem');

  const schema = displayName({
    requiredMessage: t('enterDisplayName'),
    tooShortMessage: t('displayNameIsTooShort', { length: minUserDisplayNameLength }),
    minLength: minUserDisplayNameLength
  });

  return (
    <form.AppField name={name} validators={{ [validateOn]: schema }}>
      {field => (
        <field.FormItem label={t('common:displayName')} required className={className}>
          <Input maxLength={maxUserDisplayNameLength} showCount={{ formatter: renderInputCount }} />
        </field.FormItem>
      )}
    </form.AppField>
  );
}

DisplayNameField.propTypes = {
  form: PropTypes.object.isRequired,
  name: PropTypes.string.isRequired,
  validateOn: PropTypes.oneOf(['onChange', 'onBlur', 'onSubmit']),
  className: PropTypes.string
};

export default DisplayNameField;
