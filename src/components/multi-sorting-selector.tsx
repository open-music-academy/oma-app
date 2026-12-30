import type { SortingDirection } from '../ui/sorting-hooks.ts';
import type { ValueOf } from '../domain/constants.ts';
import { Button } from './ui/button.tsx';
import React, { Fragment } from 'react';
import { IconArrowBackUp, IconPlus } from './icons/icons.tsx';
import { useTranslation } from 'react-i18next';
import SortingSelector, { type Sorting, type SortingOption } from './sorting-selector.tsx';
import { replaceItemAt } from '../utils/array-utils.ts';
import { SORTING_DIRECTION } from '../domain/constants.ts';

type MultiSortingSelectorProps = {
  onChange: (sortings: Sorting[]) => void;
  options: SortingOption[];
  size?: 'small' | 'middle' | 'large';
  sortings: Sorting[];
  defaultSorting: Sorting;
};

function MultiSortingSelector({
  sortings,
  defaultSorting,
  options,
  size = 'middle',
  onChange
}: MultiSortingSelectorProps) {
  const { t } = useTranslation('multiSortingSelector');

  const handleSortingChange = (sortingsIndex: number, newValues: Sorting) => {
    const newSortingPairs = replaceItemAt(sortings, newValues, sortingsIndex);
    onChange(newSortingPairs);
  };

  const handleAddSorterClick = () => {
    onChange([...sortings, defaultSorting]);
  };

  const handleResetClick = () => {
    onChange([defaultSorting]);
  };

  return (
    <div className="MultiSortingSelector">
      {sortings.map((sorting, sortingsIndex) => (
        <Fragment key={sortingsIndex}>
          {sortingsIndex > 0 && (
            <div className="pl-[15px] text-(length:--oma-font-size-xs)">{t('sortersJoiningText')}</div>
          )}
          <SortingSelector
            size={size}
            options={options}
            sorting={sorting}
            onChange={newValue => handleSortingChange(sortingsIndex, newValue)}
          />
        </Fragment>
      ))}
      <div className="MultiSortingSelector-sorterButtons [&_button]:text-(length:--oma-font-size-xs) grid grid-flow-col gap-2.5 px-[15px] py-[5px] [justify-content:start]">
        <Button variant="outline" size="sm" onClick={handleAddSorterClick}>
          <IconPlus />
          {t('addSorterButton')}
        </Button>
        <Button variant="outline" size="sm" onClick={handleResetClick}>
          <IconArrowBackUp />
          {t('resetSortersButton')}
        </Button>
      </div>
    </div>
  );
}

export default MultiSortingSelector;
