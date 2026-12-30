import PropTypes from 'prop-types';
import { Input } from '../input.tsx';
import React, { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { settingsLicenseShape } from '../../ui/default-prop-types.js';
import { FormItem } from '../form.tsx';

function LicenseSettings({ license = null, onChange }) {
  const { t } = useTranslation();

  const name = license?.name || '';
  const url = license?.url || '';

  const handleNameChange = event => {
    onChange({ name: event.target.value, url });
  };

  const handleUrlChange = event => {
    onChange({ name, url: event.target.value });
  };

  return (
    <div>
      <FormItem columns="full" label={t('common:name')}>
        <Input value={name} onChange={handleNameChange} />
      </FormItem>
      <FormItem columns="full" label={t('common:url')}>
        <Input value={url} onChange={handleUrlChange} />
      </FormItem>
    </div>
  );
}

LicenseSettings.propTypes = {
  license: settingsLicenseShape,
  onChange: PropTypes.func.isRequired
};

export default memo(LicenseSettings);
