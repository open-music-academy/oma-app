import type { ChangeEvent } from 'react';
import type { SettingsLicense } from '../../ui/client-types.ts';
import { Input } from '../input.tsx';
import React, { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { FormItem } from '../form.tsx';

type LicenseSettingsProps = {
  license?: SettingsLicense | null;
  onChange: (license: SettingsLicense) => void;
};

function LicenseSettings({ license = null, onChange }: LicenseSettingsProps) {
  const { t } = useTranslation();

  const name = license?.name || '';
  const url = license?.url || '';

  const handleNameChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange({ name: event.target.value, url });
  };

  const handleUrlChange = (event: ChangeEvent<HTMLInputElement>) => {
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

export default memo(LicenseSettings);
