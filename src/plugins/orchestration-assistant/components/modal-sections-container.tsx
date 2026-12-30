import { Checkbox } from '../../../components/checkbox.tsx';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import instrumentsProvider from '../instruments-provider.ts';
import type { Instrument } from '../orchestration-assistant-types.ts';

type ModalSectionsContainerProps = {
  // The ids of the selected instruments
  modalSelections: string[];
  onSelectionsChange: (instrumentIds: string[]) => void;
  instrumentsSelection: Instrument[];
  customInstrumentsCache: Instrument[];
};

type Section = { key: string; instruments: { id: string; name?: string | null }[] };

const SECTION_CLASS_NAME = 'flex flex-[1_1_25%] flex-col';

// Checkboxes for all instruments, in columns by family; the ones in the heads select a whole family or all instruments
export default function ModalSectionsContainer({
  modalSelections,
  onSelectionsChange,
  instrumentsSelection,
  customInstrumentsCache
}: ModalSectionsContainerProps) {
  const { t } = useTranslation('musikisum/educandu-plugin-orchestration-assistant');

  const getSection = (key: string): Section => ({
    key,
    instruments: instrumentsProvider.getModalSectionObjects(key, instrumentsSelection)
  });

  const tutti = getSection('tutti');
  const sections = ['strings', 'winds', 'brass', 'other'].map(getSection);
  if (customInstrumentsCache.length > 0) {
    sections.push({ key: 'custom', instruments: customInstrumentsCache });
  }

  const selectionSet = useMemo(() => new Set(modalSelections), [modalSelections]);

  const handleToggle = (ids: string[], checked: boolean) => {
    const newSelection = new Set(modalSelections);
    ids.forEach(id => (checked ? newSelection.add(id) : newSelection.delete(id)));
    onSelectionsChange(Array.from(newSelection));
  };

  const renderSectionCheckbox = ({ key, instruments }: Section) => {
    const ids = instruments.map(instrument => instrument.id);
    const isChecked = instrumentsProvider.includesAll(selectionSet, ids);
    return (
      <Checkbox
        checked={isChecked}
        indeterminate={!isChecked && instrumentsProvider.includesAny(selectionSet, ids)}
        onChange={event => handleToggle(ids, event.target.checked)}
      >
        {t(key)}
      </Checkbox>
    );
  };

  return (
    <div className="grid min-h-[400px] w-full max-w-full grid-cols-[1fr_1fr_1fr_1fr] overflow-x-auto">
      <div className="col-[1/5] row-[1/2] flex h-12 items-center">
        <div>{renderSectionCheckbox(tutti)}</div>
      </div>
      <div className="col-[1/5] row-[2/3] flex h-12 flex-row items-center gap-6 border-b border-b-[gray]">
        {sections.map(section => (
          <div key={section.key} className={SECTION_CLASS_NAME}>
            {renderSectionCheckbox(section)}
          </div>
        ))}
      </div>
      <div className="col-[1/5] row-[3/4] flex flex-row gap-6 pt-6">
        {sections.map(section => (
          <div key={section.key} className={SECTION_CLASS_NAME}>
            {section.instruments.map(instrument => (
              <Checkbox
                key={instrument.id}
                checked={selectionSet.has(instrument.id)}
                onChange={event => handleToggle([instrument.id], event.target.checked)}
              >
                {t(instrument.name as string)}
              </Checkbox>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
