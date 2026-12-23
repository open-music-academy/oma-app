import React, { useState } from 'react';
import { Rate } from '../../../rate.tsx';
import { FavoriteIcon, StarIcon } from '../../../icons/icons.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, number } from '../sample.tsx';

// Rate keeps no value of its own: a rating changes only through value and onChange
function ControlledRate({
  initialValue = 0,
  count,
  allowHalf,
  allowClear,
  disabled,
  showValue = false
}: {
  initialValue?: number;
  count?: number;
  allowHalf?: boolean;
  allowClear?: boolean;
  disabled?: boolean;
  showValue?: boolean;
}) {
  const [value, setValue] = useState(initialValue);
  return (
    <div className="flex flex-col items-center gap-2">
      <Rate
        character={<StarIcon />}
        count={count}
        allowHalf={allowHalf}
        allowClear={allowClear}
        disabled={disabled}
        value={value}
        onChange={setValue}
      />
      {showValue ? <span className="text-xs text-foreground-secondary">Value: {JSON.stringify(value)}</span> : null}
    </div>
  );
}

export default function RateSample() {
  return (
    <Sample
      title="Rate"
      source="src/components/rate.tsx"
      description="antd's Rate; the application passes the star as `character` (star-rating.jsx)"
    >
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Default">
            <ControlledRate initialValue={3} showValue />
          </SampleState>
          <SampleState label="Half stars">
            <ControlledRate initialValue={2.5} allowHalf showValue />
          </SampleState>
          <SampleState label="Disabled">
            <Rate character={<StarIcon />} value={4} disabled />
          </SampleState>
          <SampleState label="Not clearable">
            <ControlledRate initialValue={2} allowClear={false} showValue />
          </SampleState>
          <SampleState label="Ten stars">
            <ControlledRate initialValue={7} count={10} />
          </SampleState>
          <SampleState label="Another character">
            <Rate character={<FavoriteIcon />} value={2} disabled />
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            count: number(5, { min: 1, max: 10 }),
            allowHalf: boolean(),
            allowClear: boolean(true),
            disabled: boolean()
          }}
        >
          {values => <ControlledRate initialValue={3} showValue {...values} />}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
