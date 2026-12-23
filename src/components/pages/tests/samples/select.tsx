import React, { useState } from 'react';
import { Select } from '../../../select.tsx';
import type { SelectOption, SelectProps } from '../../../select.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, choice, text } from '../sample.tsx';

const INSTRUMENTS: SelectOption[] = [
  { value: 'piano', label: 'Piano' },
  { value: 'violin', label: 'Violin' },
  { value: 'cello', label: 'Cello' },
  { value: 'flute', label: 'Flute' },
  { value: 'harp', label: 'Harp', disabled: true }
];

const GROUPED: SelectOption[] = [
  {
    label: 'Strings',
    options: [
      { value: 'violin', label: 'Violin' },
      { value: 'viola', label: 'Viola' }
    ]
  },
  {
    label: 'Woodwinds',
    options: [
      { value: 'oboe', label: 'Oboe' },
      { value: 'clarinet', label: 'Clarinet' }
    ]
  }
];

const SIZES = ['small', 'middle', 'large'] as const;
const MODES = ['single', 'multiple', 'tags'] as const;

type ControlledSelectProps = {
  mode: (typeof MODES)[number];
  showSearch: boolean;
  size: (typeof SIZES)[number];
  placeholder: string;
  disabled: boolean;
  loading: boolean;
  allowClear: boolean;
};

// The value's shape changes with the mode, so the playground starts a new select for a new mode (key)
function ControlledSelect({ mode, showSearch, ...props }: ControlledSelectProps) {
  const [value, setValue] = useState<SelectProps['value']>(mode === 'single' ? undefined : []);
  // Only the props of the mode: a select hands the props it does not use to its element
  const modeProps: Partial<SelectProps> = {
    ...(mode === 'single' ? {} : { mode }),
    ...(mode === 'tags' ? { tokenSeparators: [','] } : {}),
    ...(showSearch ? { showSearch } : {})
  };
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <Select
        {...props}
        {...modeProps}
        aria-label="Instrument"
        className="w-64"
        options={INSTRUMENTS}
        value={value}
        onChange={setValue}
      />
      <span className="text-xs text-foreground-secondary">Value: {JSON.stringify(value) ?? 'undefined'}</span>
    </div>
  );
}

export default function SelectSample() {
  return (
    <Sample
      title="Select"
      source="src/components/select.tsx"
      description="antd's Select: shadcn/ui's select, or a combobox with a search or several values"
    >
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Single, with a placeholder">
            <Select aria-label="Instrument" className="w-48" options={INSTRUMENTS} placeholder="Choose an instrument" />
          </SampleState>
          <SampleState label="Single, with a value, clearable">
            <Select aria-label="Instrument" className="w-48" options={INSTRUMENTS} defaultValue="violin" allowClear />
          </SampleState>
          <SampleState label="With a search">
            <Select
              aria-label="Instrument"
              className="w-48"
              options={INSTRUMENTS}
              placeholder="Search an instrument"
              showSearch
            />
          </SampleState>
          <SampleState label="Grouped options">
            <Select aria-label="Instrument" className="w-48" options={GROUPED} placeholder="Choose an instrument" />
          </SampleState>
          <SampleState label="Single, a value chosen (options as Select.Option)">
            <Select aria-label="Key" className="w-48" defaultValue="g">
              <Select.Option value="c">C major</Select.Option>
              <Select.Option value="g">G major</Select.Option>
              <Select.Option value="d">D major</Select.Option>
            </Select>
          </SampleState>
          <SampleState label="Multiple">
            <Select
              aria-label="Instruments"
              className="w-full"
              mode="multiple"
              options={INSTRUMENTS}
              defaultValue={['piano', 'cello']}
              allowClear
            />
          </SampleState>
          <SampleState label="Tags (Enter or comma adds one)">
            <Select
              aria-label="Tags"
              className="w-full"
              mode="tags"
              tokenSeparators={[',']}
              defaultValue={['baroque', 'harmony']}
              placeholder="Add tags"
            />
          </SampleState>
          <SampleState label="Disabled">
            <Select aria-label="Instrument" className="w-48" options={INSTRUMENTS} defaultValue="flute" disabled />
            <Select
              aria-label="Instruments"
              className="w-48"
              mode="multiple"
              options={INSTRUMENTS}
              defaultValue={['piano']}
              disabled
            />
          </SampleState>
          <SampleState label="Loading">
            <Select aria-label="Instrument" className="w-48" options={INSTRUMENTS} placeholder="Single" loading />
            <Select
              aria-label="Instrument"
              className="w-48"
              options={INSTRUMENTS}
              placeholder="With a search"
              showSearch
              loading
            />
          </SampleState>
          <SampleState label="Error">
            <Select aria-label="Instrument" className="w-48" options={INSTRUMENTS} aria-invalid />
            <Select aria-label="Instruments" className="w-48" mode="multiple" options={INSTRUMENTS} aria-invalid />
          </SampleState>
          <SampleState label="Sizes">
            {SIZES.map(size => (
              <Select
                key={size}
                aria-label={size}
                className="w-48"
                options={INSTRUMENTS}
                size={size}
                defaultValue="piano"
              />
            ))}
          </SampleState>
          <SampleState label="Borderless">
            <Select
              aria-label="Instrument"
              className="w-48"
              options={INSTRUMENTS}
              variant="borderless"
              defaultValue="harp"
            />
          </SampleState>
          <SampleState label="No options">
            <Select aria-label="Instrument" className="w-48" options={[]} placeholder="Nothing to choose" />
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            mode: choice(MODES),
            showSearch: boolean(),
            size: choice(SIZES, 'middle'),
            placeholder: text('Choose an instrument'),
            disabled: boolean(),
            loading: boolean(),
            allowClear: boolean(true)
          }}
        >
          {values => <ControlledSelect key={values.mode} {...values} />}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
