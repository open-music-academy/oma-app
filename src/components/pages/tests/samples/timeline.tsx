import React from 'react';
import { Timeline } from '../../../timeline.tsx';
import type { TimelineItem } from '../../../timeline.tsx';
import { CircleCheckIcon, PencilIcon, StarIcon } from '../../../icons/icons.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, number } from '../sample.tsx';

const STEPS = [
  { key: 'created', label: '09:00', dot: <StarIcon />, children: 'Document created' },
  { key: 'edited', label: '10:30', dot: <PencilIcon />, children: 'Section on scales added' },
  { key: 'reviewed', label: '14:15', dot: <PencilIcon />, children: 'Chord examples revised' },
  { key: 'published', label: '16:45', dot: <CircleCheckIcon className="text-success" />, children: 'Published' },
  { key: 'archived', label: '18:00', dot: <StarIcon />, children: 'Archived' }
];

function itemsOf({ count, labels, dots }: { count: number; labels: boolean; dots: boolean }): TimelineItem[] {
  return STEPS.slice(0, count).map(({ key, label, dot, children }) => ({
    key,
    children,
    label: labels ? label : undefined,
    dot: dots ? dot : undefined
  }));
}

export default function TimelineSample() {
  return (
    <Sample
      title="Timeline"
      source="src/components/timeline.tsx"
      description="the generic vertical timeline (not the media player's)"
    >
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Default dots">
            <Timeline className="w-full" items={itemsOf({ count: 3, labels: false, dots: false })} />
          </SampleState>
          <SampleState label="Custom dots">
            <Timeline className="w-full" items={itemsOf({ count: 4, labels: false, dots: true })} />
          </SampleState>
          <SampleState label="With labels (line in the middle)">
            <Timeline className="w-full" items={itemsOf({ count: 3, labels: true, dots: false })} />
          </SampleState>
          <SampleState label="Labels and custom dots">
            <Timeline className="w-full" items={itemsOf({ count: 3, labels: true, dots: true })} />
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            count: number(3, { min: 0, max: STEPS.length }),
            labels: boolean(),
            dots: boolean()
          }}
        >
          {values => <Timeline className="w-full" items={itemsOf(values)} />}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
