import React from 'react';
import PropTypes from 'prop-types';
import Markdown from './markdown.jsx';

function CopyrightNotice({ value = null }) {
  return (
    !!value && (
      <div className="CopyrightNotice pt-5 text-center text-(length:--oma-font-size-sm) leading-narrow-em">
        <Markdown>{value}</Markdown>
      </div>
    )
  );
}

CopyrightNotice.propTypes = {
  value: PropTypes.string
};

export default CopyrightNotice;
