import React, { useState } from 'react';
import { Switch } from '../../../switch.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, choice, text } from '../sample.tsx';

type ControlledSwitchProps = {
  size: 'small' | 'default';
  disabled: boolean;
  checkedChildren: string;
  unCheckedChildren: string;
};

function ControlledSwitch({ size, disabled, checkedChildren, unCheckedChildren }: ControlledSwitchProps) {
  const [checked, setChecked] = useState(true);
  return (
    <div className="flex flex-col items-center gap-2">
      <Switch
        aria-label="Metronome"
        size={size}
        disabled={disabled}
        checked={checked}
        checkedChildren={checkedChildren || null}
        unCheckedChildren={unCheckedChildren || null}
        onChange={setChecked}
      />
      <span className="text-xs text-foreground-secondary">Value: {JSON.stringify(checked)}</span>
    </div>
  );
}

export default function SwitchSample() {
  return (
    <Sample title="Switch" source="src/components/switch.tsx" description="antd's Switch on shadcn/ui's switch">
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Default">
            <Switch aria-label="Off" />
            <Switch aria-label="On" defaultChecked />
          </SampleState>
          <SampleState label="Disabled">
            <Switch aria-label="Off, disabled" disabled />
            <Switch aria-label="On, disabled" disabled defaultChecked />
          </SampleState>
          <SampleState label="Small">
            <Switch aria-label="Small, off" size="small" />
            <Switch aria-label="Small, on" size="small" defaultChecked />
          </SampleState>
          <SampleState label="With texts">
            <Switch aria-label="Loop" checkedChildren="On" unCheckedChildren="Off" defaultChecked />
            <Switch aria-label="Loop, small" size="small" checkedChildren="1" unCheckedChildren="0" />
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            size: choice(['default', 'small']),
            disabled: boolean(),
            checkedChildren: text(),
            unCheckedChildren: text()
          }}
        >
          {values => <ControlledSwitch {...values} />}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
