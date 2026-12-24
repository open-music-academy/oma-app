import { cn } from 'cn';
import { useTranslation } from 'react-i18next';
import React, { useMemo, useState } from 'react';
import { Checkbox } from './checkbox.tsx';
import { Popover } from './popover.tsx';
import { Button } from './ui/button.tsx';
import { IconCircleFilled } from './icons/icons.tsx';
import { DAY_OF_WEEK } from '../domain/constants.js';
import { noop } from '../utils/noop.ts';

const ALL_VALUES = Object.values(DAY_OF_WEEK).map(val => String(val));

// A field that shows the days of the week as selected or not, and opens a popover with a checkbox for each day; the
// value is a string of the selected days' numbers (for example "135").

const valueToArray = (filterValue: string) => (filterValue || '').split('');
const arrayToValue = (filterArray: string[]) => filterArray.join('');

type DaysOfWeekSelectProps = {
  value?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
};

function DaysOfWeekSelect({ value = '', onChange = noop, disabled = false }: DaysOfWeekSelectProps) {
  const currentDisplayValues = valueToArray(value);
  const { t } = useTranslation('daysOfWeekSelect');
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [currentEditorValues, setCurrentEditorValues] = useState(ALL_VALUES);

  const dayOfWeekLabels = useMemo(() => Object.fromEntries(ALL_VALUES.map(val => [val, t(`dayOfWeek_${val}`)])), [t]);
  const daysOfWeekEditorOptions = useMemo(
    () => ALL_VALUES.map(val => ({ label: dayOfWeekLabels[val], value: val })),
    [dayOfWeekLabels]
  );

  const applyEditorChanges = () => {
    setIsEditorOpen(false);
    onChange(arrayToValue(currentEditorValues));
  };

  const handleEditorOpenChange = (newOpen: boolean) => {
    setIsEditorOpen(newOpen);
    if (newOpen) {
      setCurrentEditorValues(currentDisplayValues);
    }
  };

  const handleEditorSelectedValuesChange = (newSelectedValues: (string | number | boolean)[]) => {
    setCurrentEditorValues(oldValues => (newSelectedValues.length ? newSelectedValues.map(String) : oldValues));
  };

  const renderDayOfWeekDisplayItem = (dayOfWeek: string) => {
    const isSelected = currentDisplayValues.includes(dayOfWeek);
    const iconClasses = cn(
      'text-(length:--oma-font-size-sm)',
      disabled && 'text-disabled',
      !disabled && (isSelected ? 'text-success' : 'text-destructive')
    );

    return (
      <div
        key={dayOfWeek}
        className="grid grid-flow-col grid-cols-[repeat(2,auto)] grid-rows-[auto] items-center gap-[2px]"
      >
        <div className="font-bold">{dayOfWeekLabels[dayOfWeek]}</div>
        <div className={iconClasses}>
          <IconCircleFilled />
        </div>
      </div>
    );
  };

  const renderEditorTitle = () => {
    return <div className="p-control-wide text-(length:--oma-font-size-lg)">{t('editorTitle')}</div>;
  };

  const renderEditorContent = () => {
    return (
      <div className="p-control-wide">
        <div className="mb-[25px]">{t('editorSubtitle')}</div>
        <div className="mb-[25px]">
          <Checkbox.Group
            disabled={disabled}
            value={currentEditorValues}
            options={daysOfWeekEditorOptions}
            onChange={handleEditorSelectedValuesChange}
          />
        </div>
        <div className="mt-[25px] text-right">
          <Button onClick={applyEditorChanges}>{t('common:apply')}</Button>
        </div>
      </div>
    );
  };

  return (
    <div>
      <Popover
        trigger="click"
        disabled={disabled}
        open={isEditorOpen}
        title={renderEditorTitle()}
        content={renderEditorContent()}
        onOpenChange={handleEditorOpenChange}
      >
        <Button className="w-full justify-start" disabled={disabled} variant="field">
          <div className="grid grid-flow-col grid-cols-[repeat(7,auto)] grid-rows-[auto] gap-2.5">
            {ALL_VALUES.map(renderDayOfWeekDisplayItem)}
          </div>
        </Button>
      </Popover>
    </div>
  );
}

export default DaysOfWeekSelect;
