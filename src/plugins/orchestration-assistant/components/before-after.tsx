import React from 'react';
import { Checkbox } from '../../../components/checkbox.tsx';
import { useTranslation } from 'react-i18next';
import Info from '../../../components/info.tsx';
import type { Instrument } from '../orchestration-assistant-types.ts';
import { INSPECTOR_ITEM_CLASS_NAME } from './inspector-class-name.ts';

type BeforeAfterProps = {
  instrument: Instrument | undefined;
  onInstrumentChange: (instrument: Instrument) => void;
};

function BeforeAfter({ instrument, onInstrumentChange }: BeforeAfterProps) {
  const { t } = useTranslation('musikisum/educandu-plugin-orchestration-assistant');

  if (!instrument) {
    return null;
  }

  const handleCheckChange = (key: 'before' | 'after', value: boolean) => {
    if (instrument[key] === value) {
      return;
    }
    onInstrumentChange({ ...instrument, [key]: value });
  };

  return (
    <div className={INSPECTOR_ITEM_CLASS_NAME}>
      <div>
        <Info tooltip={t('beforeAfterInfo')} />
      </div>
      <Checkbox checked={!!instrument.before} onChange={e => handleCheckChange('before', e.target.checked)}>
        {t('before')}
      </Checkbox>
      <Checkbox checked={!!instrument.after} onChange={e => handleCheckChange('after', e.target.checked)}>
        {t('after')}
      </Checkbox>
    </div>
  );
}

export default BeforeAfter;
