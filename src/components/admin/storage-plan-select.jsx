import React from 'react';
import { Select } from '../select.tsx';
import PropTypes from 'prop-types';
import prettyBytes from 'pretty-bytes';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../locale-context.jsx';
import { storagePlanShape } from '../../ui/default-prop-types.js';
import { noop } from '../../utils/noop.ts';

const DEFAULT_STORAGE_PLAN_SELECT_STORAGE_PLANS = [];

function StoragePlanSelect({
  storagePlans = DEFAULT_STORAGE_PLAN_SELECT_STORAGE_PLANS,
  value = null,
  onChange = noop
}) {
  const { locale } = useLocale();
  const { t } = useTranslation('storagePlanSelect');

  const options = storagePlans.map(plan => ({ label: plan.name, value: plan._id }));

  const renderOption = option => {
    const plan = storagePlans.find(p => p._id === option.value);

    return (
      <div key={plan._id}>
        <div>{plan.name}</div>
        <div className="StoragePlanSelect-size">{prettyBytes(plan.maxBytes, { locale })}</div>
      </div>
    );
  };

  return (
    <Select
      allowClear
      value={value}
      className="StoragePlanSelect"
      placeholder={t('selectPlan')}
      options={options}
      optionRender={renderOption}
      onChange={onChange}
    />
  );
}

StoragePlanSelect.propTypes = {
  storagePlans: PropTypes.arrayOf(storagePlanShape),
  value: PropTypes.string,
  onChange: PropTypes.func
};

export default StoragePlanSelect;
