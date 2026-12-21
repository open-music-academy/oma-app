import React from 'react';
import classNames from 'classnames';
import { sectionDisplayProps } from '../../ui/default-prop-types.js';

function IframeDisplay({ content }) {
  return (
    <div className="Iframe">
      <iframe
        src={content.url}
        style={{ height: `${content.height}px` }}
        className={classNames(
          'Iframe-frame mx-auto my-0 block',
          { 'Iframe-frame--borderVisible': content.isBorderVisible },
          content.isBorderVisible ? '[border:1px_solid_var(--oma-border-dark)]' : '[border:none]',
          `u-width-${content.width || 100}`
        )}
      />
    </div>
  );
}

IframeDisplay.propTypes = {
  ...sectionDisplayProps
};

export default IframeDisplay;
