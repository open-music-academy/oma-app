import React from 'react';
import { Rate } from './rate.tsx';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { IconStarFilled } from './icons/icons.tsx';

function StarRating({ value = null, small = false, allowHalf = false, onChange = null }) {
  const classes = classNames(
    'StarRating inline-block leading-[100%] [&_[data-slot=rate-star]]:cursor-[unset]! [&_[data-slot=rate-star]:not(:last-child)]:me-px!',
    {
      'StarRating--small [&_[data-slot=rate-star]]:text-(length:--oma-font-size)': small,
      'cursor-pointer': !!onChange
    }
  );
  return (
    <div className={classes}>
      <Rate
        value={value}
        allowClear={false}
        disabled={!onChange}
        allowHalf={allowHalf}
        character={<IconStarFilled />}
        onChange={onChange}
      />
    </div>
  );
}

StarRating.propTypes = {
  value: PropTypes.number,
  small: PropTypes.bool,
  allowHalf: PropTypes.bool,
  onChange: PropTypes.func
};

export default StarRating;
