import React from 'react';
import { Form, FormItem } from '../../../form.tsx';
import JsNeverScrollingTextArea from '../../../never-scrolling-text-area.jsx';
import { HORIZONTAL_ALIGNMENT, VERTICAL_ALIGNMENT } from '../../../../domain/constants.js';
import { untyped } from './widget-helpers.tsx';
import { Sample, SampleSection } from '../sample.tsx';

const NeverScrollingTextArea = untyped(JsNeverScrollingTextArea);

const GRID = 'grid grid-cols-3 gap-2.5 bg-background-light p-1.5';

const ALIGNMENTS = [
  { vertical: VERTICAL_ALIGNMENT.top, horizontal: HORIZONTAL_ALIGNMENT.left },
  { vertical: VERTICAL_ALIGNMENT.middle, horizontal: HORIZONTAL_ALIGNMENT.center },
  { vertical: VERTICAL_ALIGNMENT.bottom, horizontal: HORIZONTAL_ALIGNMENT.right }
];

export default function NeverScrollingTextAreaWidget() {
  return (
    <Sample title="NeverScrollingTextArea" source="src/components/never-scrolling-text-area.jsx">
      <SampleSection title="Grid aligned (3, 4 and 5 rows at least)">
        <div className={GRID}>
          {[3, 4, 5].map(minRows => (
            <NeverScrollingTextArea key={minRows} defaultValue="Hello World" minRows={minRows} />
          ))}
        </div>
      </SampleSection>
      <SampleSection title="Alignment">
        <div className={`${GRID} min-h-25`}>
          {ALIGNMENTS.map(({ vertical, horizontal }) => (
            <NeverScrollingTextArea
              key={vertical}
              defaultValue={`${vertical}, ${horizontal}`}
              minRows={1}
              verticalAlignment={vertical}
              horizontalAlignment={horizontal}
            />
          ))}
        </div>
      </SampleSection>
      <SampleSection title="In a form (the third column with an error, the second row disabled)">
        <Form>
          <div className={GRID}>
            {[false, true].flatMap(disabled =>
              [3, 4, 5].map(minRows => (
                <FormItem key={`${disabled}-${minRows}`} status={minRows === 5 ? 'error' : undefined}>
                  <NeverScrollingTextArea defaultValue="Hello World" minRows={minRows} disabled={disabled} />
                </FormItem>
              ))
            )}
          </div>
        </Form>
      </SampleSection>
    </Sample>
  );
}
