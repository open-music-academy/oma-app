import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';

function SiteLogo({ inverted = false }) {
  return (
    <div
      className={classNames(
        'SiteLogo mx-0 my-3 text-center text-[34px] leading-[42.5px] font-black',
        inverted ? 'text-white' : 'text-primary'
      )}
    >
      Open Music Academy
    </div>
  );
}

SiteLogo.propTypes = {
  inverted: PropTypes.bool
};

export default SiteLogo;
