import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { Dropdown } from './dropdown.tsx';
import { Tooltip } from './tooltip.tsx';
import { useTranslation } from 'react-i18next';
import { SORTING_DIRECTION } from '../domain/constants.js';
import { IconArrowDown, IconArrowUp } from './icons/icons.tsx';

function SortingSelector({ sorting, options, size = 'middle', onChange }) {
  const { t } = useTranslation('sortingSelector');

  const handleUpArrowClick = () => {
    onChange({ value: sorting.value, direction: 'desc' });
  };

  const handleDownArrowClick = () => {
    onChange({ value: sorting.value, direction: 'asc' });
  };

  const handleChange = key => {
    onChange({ value: key, direction: sorting.direction });
  };

  const sortingSelectorClasses = classNames(
    'SortingSelector relative flex items-center px-content text-foreground underline select-none hovered:no-underline active:no-underline',
    {
      'h-(--oma-control-height-sm)': size === 'small',
      'h-(--oma-control-height-lg)': size === 'large',
      'h-(--oma-control-height)': size !== 'small' && size !== 'large'
    }
  );

  const items = options.map(option => ({
    key: option.value,
    label: option.label
  }));

  const selectedOption = options.find(option => option.value === sorting.value);

  return (
    <div className={sortingSelectorClasses}>
      <Dropdown items={items} onSelect={handleChange}>
        <Tooltip placement="top" title={t('changeSortingValue')}>
          <a>{selectedOption.appliedLabel || selectedOption.label}</a>
        </Tooltip>
      </Dropdown>

      {sorting.direction === 'asc' && (
        <Tooltip placement="top" title={t('changeSortingDirectionDescending')}>
          <IconArrowUp
            aria-label="Sort descending"
            className="SortingSelector-direction px-2.5 py-0"
            onClick={handleUpArrowClick}
          />
        </Tooltip>
      )}
      {sorting.direction === 'desc' && (
        <Tooltip placement="top" title={t('changeSortingDirectionAscending')}>
          <IconArrowDown
            aria-label="Sort ascending"
            className="SortingSelector-direction px-2.5 py-0"
            onClick={handleDownArrowClick}
          />
        </Tooltip>
      )}
    </div>
  );
}

SortingSelector.propTypes = {
  onChange: PropTypes.func.isRequired,
  options: PropTypes.arrayOf(
    PropTypes.shape({
      appliedLabel: PropTypes.string,
      label: PropTypes.string.isRequired,
      value: PropTypes.string.isRequired
    })
  ).isRequired,
  size: PropTypes.oneOf(['small', 'middle', 'large']),
  sorting: PropTypes.shape({
    value: PropTypes.string.isRequired,
    direction: PropTypes.oneOf(Object.values(SORTING_DIRECTION)).isRequired
  }).isRequired
};

export default SortingSelector;
