import React, { useState } from 'react';
import MarkdownInput from '../../../markdown-input.tsx';
import { Playground, Sample, SampleSection, boolean, number } from '../sample.tsx';
import { Output, useEventLog } from './widget-helpers.tsx';

export default function MarkdownInputWidget() {
  const { log, logEvent } = useEventLog();
  const [value, setValue] = useState('');

  return (
    <Sample title="MarkdownInput" source="src/components/markdown-input.jsx">
      <SampleSection title="Playground">
        <Playground
          controls={{
            inline: boolean(),
            disabled: boolean(),
            debounced: boolean(),
            preview: boolean(),
            sanitizeCdnUrls: boolean(),
            maxLength: number(0, { min: 0, step: 10 })
          }}
        >
          {props => (
            <div className="w-full">
              <MarkdownInput
                {...props}
                value={value}
                onBlur={() => logEvent('onBlur')}
                onChange={(event: { target: { value: string } }) => {
                  setValue(event.target.value);
                  logEvent('onChange', event.target.value);
                }}
              />
            </div>
          )}
        </Playground>
      </SampleSection>
      <SampleSection title="Event log">
        <Output height="h-36">{log}</Output>
      </SampleSection>
    </Sample>
  );
}
