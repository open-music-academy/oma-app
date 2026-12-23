import React, { useState } from 'react';
import type { ComponentProps } from 'react';
import { Segmented } from '../../../segmented.tsx';
import { AlignCenterIcon, AlignLeftIcon, AlignRightIcon } from '../../../icons/icons.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, number } from '../sample.tsx';

type SegmentedOptions = ComponentProps<typeof Segmented>['options'];

const INSTRUMENTS = ['Piano', 'Violin', 'Cello', 'Flute', 'Harp'];

const ALIGNMENTS: SegmentedOptions = [
  { value: 'left', label: <AlignLeftIcon aria-label="Left" /> },
  { value: 'center', label: <AlignCenterIcon aria-label="Center" /> },
  { value: 'right', label: <AlignRightIcon aria-label="Right" /> }
];

const WITH_DISABLED: SegmentedOptions = [
  { value: 'score', label: 'Score' },
  { value: 'audio', label: 'Audio', disabled: true },
  { value: 'video', label: 'Video' }
];

function SegmentedDemo({ options, initialValue }: { options: SegmentedOptions; initialValue: string | number }) {
  const [value, setValue] = useState(initialValue);
  return <Segmented options={options} value={value} onChange={setValue} />;
}

export default function SegmentedSample() {
  return (
    <Sample title="Segmented" source="src/components/segmented.tsx">
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Text options">
            <SegmentedDemo options={INSTRUMENTS.slice(0, 3)} initialValue="Piano" />
          </SampleState>
          <SampleState label="Number options">
            <SegmentedDemo options={[2, 3, 4, 6]} initialValue={4} />
          </SampleState>
          <SampleState label="With a disabled option">
            <SegmentedDemo options={WITH_DISABLED} initialValue="score" />
          </SampleState>
          <SampleState label="Icons as labels">
            <SegmentedDemo options={ALIGNMENTS} initialValue="center" />
          </SampleState>
          <SampleState label="No value">
            <Segmented options={INSTRUMENTS.slice(0, 3)} />
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            count: number(3, { min: 1, max: 5 }),
            disableSecond: boolean()
          }}
        >
          {({ count, disableSecond }) => (
            <SegmentedDemo
              key={count}
              options={INSTRUMENTS.slice(0, count).map((name, index) => ({
                value: name,
                label: name,
                disabled: disableSecond && index === 1
              }))}
              initialValue={INSTRUMENTS[0]}
            />
          )}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
