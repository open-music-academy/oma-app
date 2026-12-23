import React from 'react';
import type { ComponentProps } from 'react';
import { Steps } from '../../../steps.tsx';
import type { StepItem } from '../../../steps.tsx';
import { IconCircleCheck, IconCloudUpload, IconPencil, IconWorldUpload, IconSettings } from '../../../icons/icons.tsx';
import { Playground, Sample, SampleSection, SampleState, boolean, number } from '../sample.tsx';

type StepStatus = NonNullable<StepItem['status']>;

const STEPS = [
  { title: 'Upload', icon: <IconCloudUpload /> },
  { title: 'Edit', icon: <IconPencil /> },
  { title: 'Settings', icon: <IconSettings /> },
  { title: 'Review', icon: <IconCircleCheck /> },
  { title: 'Publish', icon: <IconWorldUpload size="1.1em" stroke={1} /> }
];

function itemsAt(count: number, current: number, isError: boolean): StepItem[] {
  return STEPS.slice(0, count).map((step, index) => {
    let status: StepStatus = 'wait';
    if (index < current) {
      status = 'finish';
    } else if (index === current) {
      status = isError ? 'error' : 'process';
    }
    return { ...step, status };
  });
}

function StepsState({ label, items }: { label: string; items: ComponentProps<typeof Steps>['items'] }) {
  return (
    <SampleState label={label}>
      <Steps items={items} labelPlacement="vertical" size="small" />
    </SampleState>
  );
}

export default function StepsSample() {
  return (
    <Sample
      title="Steps"
      source="src/components/steps.tsx"
      description="each item brings its own icon; the status colors the icon and the line after it"
    >
      <SampleSection title="States">
        {/* One state per row: the steps need the width */}
        <div className="flex flex-col gap-4">
          <StepsState label="At the start" items={itemsAt(3, 0, false)} />
          <StepsState label="In progress" items={itemsAt(3, 1, false)} />
          <StepsState label="Finished" items={itemsAt(3, 3, false)} />
          <StepsState label="Error" items={itemsAt(3, 1, true)} />
          <StepsState label="Waiting (no status)" items={STEPS.slice(0, 3)} />
        </div>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            count: number(4, { min: 1, max: 5 }),
            current: number(1, { min: 0, max: 5 }),
            error: boolean(),
            titles: boolean(true)
          }}
        >
          {({ count, current, error, titles }) => (
            <Steps
              items={itemsAt(count, current, error).map(item => (titles ? item : { ...item, title: undefined }))}
              labelPlacement="vertical"
              size="small"
            />
          )}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
