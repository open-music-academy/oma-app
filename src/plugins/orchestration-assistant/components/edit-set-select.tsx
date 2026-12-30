import { Select } from '../../../components/select.tsx';
import { useTranslation } from 'react-i18next';
import React, { useState, useEffect, useMemo } from 'react';
import instrumentsProvider from '../instruments-provider.ts';
import { INSPECTOR_ITEM_CLASS_NAME } from './inspector-class-name.ts';

type EditSetSelectProps = {
  // The ids of the instruments in the table
  modalSelections: string[];
  onSelect: (instrumentIds: string[]) => void;
};

function EditSetSelect({ modalSelections, onSelect }: EditSetSelectProps) {
  const { t } = useTranslation('musikisum/educandu-plugin-orchestration-assistant');

  const sets = instrumentsProvider.getSets;

  const [currentKey, setCurrentKey] = useState<string>();

  const { orchestraOptions, chamberOptions } = useMemo(() => {
    const toOpt = (key: string, group: string) => ({
      key: `${group}:${key}`,
      value: key,
      label: t(key)
    });
    return {
      orchestraOptions: Object.keys(instrumentsProvider.getOrchestraSets).map(key => toOpt(key, 'orch')),
      chamberOptions: Object.keys(instrumentsProvider.getChamberSets).map(key => toOpt(key, 'chamber'))
    };
  }, [t]);

  // Set initial or sync selection
  useEffect(() => {
    let nextKey: string | undefined;
    for (const [key, instrKeyCollection] of Object.entries(sets)) {
      if (instrumentsProvider.hasTheSameInstruments(modalSelections, instrKeyCollection)) {
        nextKey = key;
        break;
      }
    }
    setCurrentKey(prev => (prev === nextKey ? prev : nextKey));
  }, [modalSelections, sets]);

  const onSetChange = (key: string) => {
    setCurrentKey(key);
    if (sets[key]) {
      onSelect(sets[key]);
    }
  };

  return (
    <div className={INSPECTOR_ITEM_CLASS_NAME}>
      <Select
        placeholder={t('sets')}
        value={currentKey}
        onChange={value => onSetChange(value as string)}
        className="max-w-[200px] [@media(max-width:860px)]:w-full [@media(max-width:860px)]:max-w-full"
        options={[
          {
            key: 'group:orchestra',
            label: t('orchestra'),
            title: t('orchestra'),
            options: orchestraOptions
          },
          {
            key: 'group:chamber',
            label: t('chamber'),
            title: t('chamber'),
            options: chamberOptions
          }
        ]}
      />
    </div>
  );
}

export default EditSetSelect;
