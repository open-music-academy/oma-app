import { Select, type SelectProps } from './select.tsx';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useService } from './container-context.ts';
import type { License } from '../resources/license-manager.ts';
import LicenseManager from '../resources/license-manager.ts';
import { noop } from '../utils/noop.ts';

export const ALL_RIGHTS_RESERVED_KEY = 'all-rights-reserved';

type LicenseSelectProps = Omit<SelectProps, 'mode' | 'options' | 'value' | 'onChange'> & {
  multi?: boolean;
  value?: string | string[] | null;
  includeAllRightsReserved?: boolean;
  onChange?: (
    keyOrKeys: string | string[] | null,
    licenseOrLicenses: License | (License | undefined)[] | null | undefined,
    allRightsReserved: boolean
  ) => void;
};

function LicenseSelect({
  multi = false,
  value = null,
  includeAllRightsReserved = false,
  onChange = noop,
  ...selectProps
}: LicenseSelectProps) {
  const { t } = useTranslation();
  const licenseManager = useService(LicenseManager);
  const licenseOptions = useMemo(() => {
    const opts = licenseManager.getLicenses().map(l => ({ label: l.key, value: l.key }));
    return includeAllRightsReserved
      ? [{ label: `(${t('common:allRightsReserved')})`, value: ALL_RIGHTS_RESERVED_KEY }, ...opts]
      : opts;
  }, [licenseManager, includeAllRightsReserved, t]);

  const handleLicenseChange = (keyOrKeys: SelectProps['value']) => {
    let licenseOrLicenses: License | (License | undefined)[] | null | undefined = null;
    let allRightsReserved = false;

    if (Array.isArray(keyOrKeys)) {
      licenseOrLicenses = [];
      for (const key of keyOrKeys) {
        if (key === ALL_RIGHTS_RESERVED_KEY) {
          allRightsReserved = true;
        } else {
          licenseOrLicenses.push(licenseManager.getLicenseByKey(key as string));
        }
      }
    } else if (keyOrKeys === ALL_RIGHTS_RESERVED_KEY) {
      allRightsReserved = true;
    } else {
      licenseOrLicenses = licenseManager.getLicenseByKey(keyOrKeys as string);
    }

    onChange((keyOrKeys as string | string[] | null | undefined) ?? null, licenseOrLicenses, allRightsReserved);
  };

  return (
    <Select
      {...selectProps}
      options={licenseOptions}
      mode={multi ? 'multiple' : null}
      value={multi ? value || [] : value || null}
      onChange={handleLicenseChange}
    />
  );
}

export default LicenseSelect;
