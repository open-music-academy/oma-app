import React from 'react';
import updateValidation from './update-validation.js';
import TableOfInstruments from './table-of-instruments.jsx';
import { sectionDisplayProps } from '../../ui/default-prop-types.js';
import { contentWidthClassName } from '../../components/utility-classes.ts';

export default function OrchestrationAssistantDisplay({ content }) {
  const { from, to, width, instrumentsSelection } = updateValidation.checkContentAfterUpdate(content);

  return (
    <div className="EP_Educandu_Orchestration_Assistant_Display">
      <div className={`mx-auto my-0 ${contentWidthClassName(width)}`}>
        <TableOfInstruments from={from} to={to} selection={instrumentsSelection} />
      </div>
    </div>
  );
}

OrchestrationAssistantDisplay.propTypes = {
  ...sectionDisplayProps
};
