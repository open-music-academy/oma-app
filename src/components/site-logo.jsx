import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';

function SiteLogo({ inverted = false }) {
  return <div className={classNames('SiteLogo', { 'SiteLogo--inverted': inverted })}>Open Music Academy</div>;
}

SiteLogo.propTypes = {
  inverted: PropTypes.bool
};

export default SiteLogo;
