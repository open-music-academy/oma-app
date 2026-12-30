import type { StoragePlan } from '../../ui/client-types.ts';
import React from 'react';
import { Select, type SelectOption } from '../select.tsx';
import prettyBytes from 'pretty-bytes';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../locale-context.tsx';
import { noop } from '../../utils/noop.ts';

const DEFAULT_STORAGE_PLAN_SELECT_STORAGE_PLANS: StoragePlan[] = [];

type StoragePlanSelectProps = {
  storagePlans?: StoragePlan[];
  value?: string | null;
  onChange?: (storagePlanId: string | null) => void;
};

function StoragePlanSelect({
  storagePlans = DEFAULT_STORAGE_PLAN_SELECT_STORAGE_PLANS,
  value = null,
  onChange = noop
}: StoragePlanSelectProps) {
  // There is no `locale`, so the sizes are not localized (a known bug, kept as it was)
  const { locale } = useLocale() as { locale?: undefined };
  const { t } = useTranslation('storagePlanSelect');

  const options = storagePlans.map(plan => ({ label: plan.name, value: plan._id }));

  const renderOption = (option: SelectOption) => {
    const plan = storagePlans.find(p => p._id === option.value);

    return (
      <div key={plan!._id}>
        <div>{plan!.name}</div>
        <div className="text-[75%]">{prettyBytes(plan!.maxBytes, { locale })}</div>
      </div>
    );
  };

  return (
    <Select
      allowClear
      value={value}
      className="StoragePlanSelect w-full"
      placeholder={t('selectPlan')}
      options={options}
      optionRender={renderOption}
      onChange={planId => onChange(planId as string | null)}
    />
  );
}

export default StoragePlanSelect;
