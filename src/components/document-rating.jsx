import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import StarRating from './star-rating.jsx';
import { useTranslation } from 'react-i18next';
import { useNumberFormat } from './locale-context.jsx';

function DocumentRating({ value = null, totalCount = 0, oneLine = false, small = false }) {
  const { t } = useTranslation('documentRating');
  const formatNumber = useNumberFormat({ minDecimalPlaces: 1, maxDecimalPlaces: 1 });

  return (
    <div
      className={classNames(
        'DocumentRating inline-grid justify-items-center',
        oneLine
          ? 'grid-cols-[repeat(2,auto)_var(--oma-control-spacing)_auto] grid-rows-[auto] items-center [grid-template-areas:"value_stars_empty_totalCount"]'
          : 'grid-cols-[repeat(2,auto)] grid-rows-[repeat(2,auto)] [align-items:end] [grid-template-areas:"value_stars"_"empty_totalCount"]'
      )}
    >
      {value !== null && (
        <div
          className={classNames(
            'pr-control [grid-area:value]',
            small ? 'font-normal text-(length:--oma-font-size-sm)' : 'font-bold'
          )}
        >
          {formatNumber(value)}
        </div>
      )}
      <div className="[grid-area:stars]">
        <StarRating value={value} small={small} allowHalf />
      </div>
      <div className="text-(length:--oma-font-size-xs) [grid-area:totalCount]">
        {t('totalCountText', { totalCount })}
      </div>
    </div>
  );
}

DocumentRating.propTypes = {
  value: PropTypes.number,
  totalCount: PropTypes.number,
  oneLine: PropTypes.bool,
  small: PropTypes.bool
};

export default DocumentRating;
