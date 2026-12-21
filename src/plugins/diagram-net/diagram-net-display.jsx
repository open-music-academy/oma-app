import React from 'react';
import { sectionDisplayProps } from '../../ui/default-prop-types.js';
import { contentWidthClassName } from '../../components/utility-classes.ts';

function DiagramNetDisplay({ content }) {
  const { image, width } = content;
  return (
    <div className="DiagramNetDisplay">
      {!!image && (
        <img
          className={`DiagramNetDisplay-image mx-auto my-0 block max-w-full ${contentWidthClassName(width)}`}
          src={image}
        />
      )}
    </div>
  );
}

DiagramNetDisplay.propTypes = {
  ...sectionDisplayProps
};

export default DiagramNetDisplay;
