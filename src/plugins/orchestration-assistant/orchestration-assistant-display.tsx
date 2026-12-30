import React from 'react';
import updateValidation from './update-validation.ts';
import TableOfInstruments from './table-of-instruments.tsx';
import { contentWidthClassName } from '../../components/utility-classes.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { OrchestrationAssistantContent } from './orchestration-assistant-info.tsx';

export default function OrchestrationAssistantDisplay({ content }: SectionDisplayProps<OrchestrationAssistantContent>) {
  const { from, to, width, instrumentsSelection } = updateValidation.checkContentAfterUpdate(content);

  return (
    <div>
      <div className={`mx-auto my-0 ${contentWidthClassName(width)}`}>
        <TableOfInstruments from={from} to={to} selection={instrumentsSelection} />
      </div>
    </div>
  );
}
