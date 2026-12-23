import React, { useState } from 'react';
import { Radio } from '../../../radio.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, choice } from '../sample.tsx';

type RadioValue = string | number | boolean | null;

const KEYS = ['C major', 'G major', 'D major'];

const OPTIONS = [
  { label: 'Beginner', value: 'beginner' },
  { label: 'Advanced', value: 'advanced' },
  { label: 'Expert', value: 'expert', disabled: true }
];

const SIZES = ['small', 'middle', 'large'] as const;

type ControlledGroupProps = {
  optionType: 'default' | 'button';
  buttonStyle: 'outline' | 'solid';
  size: (typeof SIZES)[number];
  disabled: boolean;
};

function ControlledGroup({ optionType, buttonStyle, size, disabled }: ControlledGroupProps) {
  const [value, setValue] = useState<RadioValue>('G major');
  return (
    <div className="flex flex-col items-center gap-2">
      <Radio.Group
        options={KEYS}
        optionType={optionType}
        buttonStyle={buttonStyle}
        size={size}
        disabled={disabled}
        value={value}
        onChange={event => setValue(event.target.value)}
      />
      <span className="text-xs text-foreground-secondary">Value: {JSON.stringify(value)}</span>
    </div>
  );
}

function StandaloneRadio() {
  const [checked, setChecked] = useState(false);
  return (
    <>
      <Radio value="metronome" checked={checked} onChange={() => setChecked(true)}>
        Metronome
      </Radio>
      <span className="text-xs text-foreground-secondary">Checked: {JSON.stringify(checked)}</span>
    </>
  );
}

export default function RadioSample() {
  return (
    <Sample title="Radio" source="src/components/radio.tsx" description="antd's Radio, Radio.Group and Radio.Button">
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Group">
            <Radio.Group defaultValue="C major">
              {KEYS.map(key => (
                <Radio key={key} value={key}>
                  {key}
                </Radio>
              ))}
            </Radio.Group>
          </SampleState>
          <SampleState label="Group, one option disabled">
            <Radio.Group options={OPTIONS} defaultValue="beginner" />
          </SampleState>
          <SampleState label="Disabled">
            <Radio.Group options={KEYS} defaultValue="G major" disabled />
          </SampleState>
          <SampleState label="Error">
            <Radio.Group defaultValue={null}>
              <Radio value="yes" aria-invalid>
                Yes
              </Radio>
              <Radio value="no" aria-invalid>
                No
              </Radio>
            </Radio.Group>
          </SampleState>
          <SampleState label="Outside a group">
            <StandaloneRadio />
          </SampleState>
          <SampleState label="Buttons, outline">
            <Radio.Group defaultValue="piano">
              <Radio.Button value="piano">Piano</Radio.Button>
              <Radio.Button value="guitar">Guitar</Radio.Button>
              <Radio.Button value="drums">Drums</Radio.Button>
            </Radio.Group>
          </SampleState>
          <SampleState label="Buttons, solid">
            <Radio.Group defaultValue="guitar" buttonStyle="solid">
              <Radio.Button value="piano">Piano</Radio.Button>
              <Radio.Button value="guitar">Guitar</Radio.Button>
              <Radio.Button value="drums" disabled>
                Drums
              </Radio.Button>
            </Radio.Group>
          </SampleState>
          <SampleState label="Buttons, disabled">
            <Radio.Group options={KEYS} optionType="button" defaultValue="C major" disabled />
          </SampleState>
          <SampleState label="Button sizes">
            {SIZES.map(size => (
              <Radio.Group key={size} options={['4/4', '3/4']} optionType="button" size={size} defaultValue="4/4" />
            ))}
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            optionType: choice(['default', 'button']),
            buttonStyle: choice(['outline', 'solid']),
            size: choice(SIZES, 'middle'),
            disabled: boolean()
          }}
        >
          {values => <ControlledGroup {...values} />}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
