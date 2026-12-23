import { Button } from './ui/button.tsx';
import PropTypes from 'prop-types';
import React, { Fragment } from 'react';
import { IconArrowBackUp, IconPlus } from './icons/icons.tsx';
import { useTranslation } from 'react-i18next';
import SortingSelector from './sorting-selector.jsx';
import { replaceItemAt } from '../utils/array-utils.js';
import { SORTING_DIRECTION } from '../domain/constants.js';

function MultiSortingSelector({ sortings, defaultSorting, options, size = 'middle', onChange }) {
  const { t } = useTranslation('multiSortingSelector');

  const handleSortingChange = (sortingsIndex, newValues) => {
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
      <div className="MultiSortingSelector-sorterButtons [&_button]:text-(length:--oma-font-size-xs)! grid grid-flow-col gap-2.5 px-[15px] py-[5px] [justify-content:start]">
        <Button variant="outline" size="sm" onClick={handleAddSorterClick}>
          <IconPlus aria-label="plus" />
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

MultiSortingSelector.propTypes = {
  onChange: PropTypes.func.isRequired,
  options: PropTypes.arrayOf(
    PropTypes.shape({
      appliedLabel: PropTypes.string,
      label: PropTypes.string.isRequired,
      value: PropTypes.string.isRequired
    })
  ).isRequired,
  size: PropTypes.oneOf(['small', 'middle', 'large']),
  sortings: PropTypes.arrayOf(
    PropTypes.shape({
      value: PropTypes.string.isRequired,
      direction: PropTypes.oneOf(Object.values(SORTING_DIRECTION)).isRequired
    })
  ).isRequired,
  defaultSorting: PropTypes.shape({
    value: PropTypes.string.isRequired,
    direction: PropTypes.oneOf(Object.values(SORTING_DIRECTION)).isRequired
  }).isRequired
};

export default MultiSortingSelector;
