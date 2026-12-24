import React from 'react';
import { cn } from 'cn';
import StarRating from './star-rating.tsx';
import { useTranslation } from 'react-i18next';
import { useNumberFormat } from './locale-context.jsx';

// A document's average rating as a number and stars, with the number of ratings under the stars or, with `oneLine`,
// after them.

type DocumentRatingProps = {
  value?: number | null;
  totalCount?: number;
  oneLine?: boolean;
  small?: boolean;
};

function DocumentRating({ value = null, totalCount = 0, oneLine = false, small = false }: DocumentRatingProps) {
  const { t } = useTranslation('documentRating');
  const formatNumber = useNumberFormat({ minDecimalPlaces: 1, maxDecimalPlaces: 1 });

  return (
    <div
      className={cn(
        'inline-grid justify-items-center',
        oneLine
          ? 'grid-cols-[repeat(2,auto)_var(--oma-control-spacing)_auto] grid-rows-[auto] items-center [grid-template-areas:"value_stars_empty_totalCount"]'
          : 'grid-cols-[repeat(2,auto)] grid-rows-[repeat(2,auto)] [align-items:end] [grid-template-areas:"value_stars"_"empty_totalCount"]'
      )}
    >
      {value !== null && (
        <div
          className={cn(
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

export default DocumentRating;
