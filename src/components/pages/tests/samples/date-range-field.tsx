import React, { useState } from 'react';
import { DateRangeField } from '../../../date-range-field.tsx';
import type { DateRange } from '../../../date-range-field.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, text } from '../sample.tsx';

const TODAY = new Date();
const MONTH_START = new Date(TODAY.getFullYear(), TODAY.getMonth(), 1);
const MONTH_MIDDLE = new Date(TODAY.getFullYear(), TODAY.getMonth(), 15);
const EMPTY_RANGE: DateRange = [null, null];
const PLACEHOLDER: [string, string] = ['From', 'Until'];
const NO_PLACEHOLDER: [string, string] = ['', ''];

const isInFuture = (date: Date) => date > new Date();

// The days as they are, in local time (JSON would show them in UTC, shifted by the time zone)
const describe = (range: DateRange) => JSON.stringify(range.map(date => (date ? date.toDateString() : null)));

type ControlledFieldProps = {
  initialValue?: DateRange;
  placeholder?: [string, string];
  allowClear?: boolean;
  disabled?: boolean;
  noFuture?: boolean;
};

function ControlledField({
  initialValue = EMPTY_RANGE,
  placeholder = PLACEHOLDER,
  allowClear,
  disabled,
  noFuture = false
}: ControlledFieldProps) {
  const [value, setValue] = useState<DateRange>(initialValue);
  return (
    <div className="flex w-full flex-col gap-2">
      <DateRangeField
        value={value}
        placeholder={placeholder}
        allowClear={allowClear}
        disabled={disabled}
        disabledDate={noFuture ? isInFuture : undefined}
        onChange={setValue}
      />
      <span className="text-xs text-foreground-secondary">Value: {describe(value)}</span>
    </div>
  );
}

export default function DateRangeFieldSample() {
  return (
    <Sample
      title="DateRangeField"
      source="src/components/date-range-field.tsx"
      description="replaces antd's RangePicker; either end may stay empty"
    >
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Empty, with placeholders">
            <ControlledField />
          </SampleState>
          <SampleState label="With a range, clearable">
            <ControlledField initialValue={[MONTH_START, MONTH_MIDDLE]} allowClear />
          </SampleState>
          <SampleState label="Open end">
            <ControlledField initialValue={[MONTH_START, null]} allowClear />
          </SampleState>
          <SampleState label="No days in the future">
            <ControlledField noFuture />
          </SampleState>
          <SampleState label="Disabled">
            <ControlledField initialValue={[MONTH_START, MONTH_MIDDLE]} disabled />
          </SampleState>
          <SampleState label="Without placeholders">
            <ControlledField placeholder={NO_PLACEHOLDER} />
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            from: text('From'),
            until: text('Until'),
            allowClear: boolean(true),
            disabled: boolean(),
            noFuture: boolean()
          }}
        >
          {({ from, until, ...values }) => (
            <div className="w-80">
              <ControlledField placeholder={[from, until]} {...values} />
            </div>
          )}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
