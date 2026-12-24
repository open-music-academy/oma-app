import React from 'react';
import { cn } from 'cn';
import { Rate } from './rate.tsx';
import { IconStarFilled } from './icons/icons.tsx';

// A row of five stars; read-only unless `onChange` is given.

type StarRatingProps = {
  value?: number | null;
  small?: boolean;
  allowHalf?: boolean;
  onChange?: ((value: number) => void) | null;
};

function StarRating({ value = null, small = false, allowHalf = false, onChange = null }: StarRatingProps) {
  return (
    <div className={cn('inline-block leading-[100%]', !!onChange && 'cursor-pointer')}>
      <Rate
        value={value}
        allowClear={false}
        disabled={!onChange}
        allowHalf={allowHalf}
        variant="compact"
        size={small ? 'small' : 'default'}
        character={<IconStarFilled />}
        onChange={onChange ?? undefined}
      />
    </div>
  );
}

export default StarRating;
