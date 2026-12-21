import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';

function InputAndPreview({ input = null, preview = null, inline = false }) {
  const previewClasses = classNames(
    'InputAndPreview-preview grid min-h-[calc(2*var(--oma-control-height))] rounded-md border border-border-light bg-background-light px-[11px] py-1 [outline:0] [transition:border-color_0.3s,box-shadow_0.3s] [&_.InputAndPreview-preview--inline]:min-h-(--oma-control-height)!',
    { 'InputAndPreview-preview--inline': inline }
  );
  return (
    <div className="InputAndPreview grid grid-cols-[50%_50%] gap-control phone:grid-cols-[1fr] phone:gap-content">
      <div className="grid">{input}</div>
      <div className={previewClasses}>{preview}</div>
    </div>
  );
}

InputAndPreview.propTypes = {
  inline: PropTypes.bool,
  input: PropTypes.node,
  preview: PropTypes.node
};

export default InputAndPreview;
