import React from 'react';
import { Timeline } from '../../../timeline.tsx';
import type { TimelineItem } from '../../../timeline.tsx';
import { IconCircleCheck, IconPencil, IconStarFilled } from '../../../icons/icons.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, choice, number } from '../sample.tsx';

const STEPS = [
  { key: 'created', label: '09:00', dot: <IconStarFilled />, children: 'Document created' },
  { key: 'edited', label: '10:30', dot: <IconPencil />, children: 'Section on scales added' },
  { key: 'reviewed', label: '14:15', dot: <IconPencil />, children: 'Chord examples revised' },
  { key: 'published', label: '16:45', dot: <IconCircleCheck className="text-success" />, children: 'Published' },
  { key: 'archived', label: '18:00', dot: <IconStarFilled />, children: 'Archived' }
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
          <SampleState label="Narrow labels (hidden on phones)">
            <Timeline className="w-full" labelWidth="narrow" items={itemsOf({ count: 3, labels: true, dots: true })} />
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            count: number(3, { min: 0, max: STEPS.length }),
            labels: boolean(),
            dots: boolean(),
            labelWidth: choice(['half', 'narrow'])
          }}
        >
          {values => <Timeline className="w-full" labelWidth={values.labelWidth} items={itemsOf(values)} />}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
