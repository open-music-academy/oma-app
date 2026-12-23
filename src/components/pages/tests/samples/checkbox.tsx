import React, { useState } from 'react';
import { Checkbox } from '../../../checkbox.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, text } from '../sample.tsx';

const INSTRUMENTS = ['Piano', 'Violin', 'Cello', 'Flute'];

const OPTIONS = [
  { label: 'Major', value: 'major' },
  { label: 'Minor', value: 'minor' },
  { label: 'Dorian', value: 'dorian', disabled: true }
];

function ControlledCheckbox({
  label,
  disabled,
  indeterminate
}: {
  label: string;
  disabled: boolean;
  indeterminate: boolean;
}) {
  const [checked, setChecked] = useState(false);
  return (
    <div className="flex flex-col items-center gap-2">
      <Checkbox
        checked={checked}
        disabled={disabled}
        indeterminate={indeterminate}
        onChange={event => setChecked(event.target.checked)}
      >
        {label || null}
      </Checkbox>
      <span className="text-xs text-foreground-secondary">Value: {JSON.stringify(checked)}</span>
    </div>
  );
}

function ControlledGroup({ disabled }: { disabled: boolean }) {
  const [value, setValue] = useState<(string | number | boolean)[]>(['Piano']);
  return (
    <div className="flex flex-col items-center gap-2">
      <Checkbox.Group options={INSTRUMENTS} value={value} disabled={disabled} onChange={setValue} />
      <span className="text-xs text-foreground-secondary">Value: {JSON.stringify(value)}</span>
    </div>
  );
}

export default function CheckboxSample() {
  return (
    <Sample title="Checkbox" source="src/components/checkbox.tsx" description="antd's Checkbox on shadcn/ui's checkbox">
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Default">
            <Checkbox>Unchecked</Checkbox>
            <Checkbox defaultChecked>Checked</Checkbox>
          </SampleState>
          <SampleState label="Indeterminate">
            <Checkbox indeterminate>Some lessons</Checkbox>
          </SampleState>
          <SampleState label="Disabled">
            <Checkbox disabled>Unchecked</Checkbox>
            <Checkbox disabled defaultChecked>
              Checked
            </Checkbox>
          </SampleState>
          <SampleState label="Error">
            <Checkbox aria-invalid>Accept the terms</Checkbox>
          </SampleState>
          <SampleState label="Without a label">
            <Checkbox aria-label="Select the lesson" />
            <Checkbox aria-label="Select the lesson" defaultChecked />
          </SampleState>
          <SampleState label="Group, one option disabled">
            <Checkbox.Group options={OPTIONS} defaultValue={['major']} />
          </SampleState>
          {/* Checkboxes as children in a layout of their own, as in the voting form of the charts plugin, where the
              options not chosen are disabled once the maximum number of choices is reached */}
          <SampleState label="Group, vertical, at most two">
            <Checkbox.Group defaultValue={['Violin', 'Cello']}>
              <div className="inline-flex flex-col gap-2">
                {INSTRUMENTS.map(instrument => (
                  <Checkbox key={instrument} value={instrument} disabled={!['Violin', 'Cello'].includes(instrument)}>
                    {instrument}
                  </Checkbox>
                ))}
              </div>
            </Checkbox.Group>
          </SampleState>
          <SampleState label="Group, disabled">
            <Checkbox.Group options={INSTRUMENTS} defaultValue={['Cello']} disabled />
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            children: text('Show the solution'),
            disabled: boolean(),
            indeterminate: boolean(),
            group: boolean()
          }}
        >
          {({ children, disabled, indeterminate, group }) =>
            group ? (
              <ControlledGroup disabled={disabled} />
            ) : (
              <ControlledCheckbox label={children} disabled={disabled} indeterminate={indeterminate} />
            )
          }
        </Playground>
      </SampleSection>
    </Sample>
  );
}
