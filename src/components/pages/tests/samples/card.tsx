import React from 'react';
import { Card } from '../../../card.tsx';
import { IconPencil, IconSettings, IconTrash } from '../../../icons/icons.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, choice, text } from '../sample.tsx';

const ACTIONS = [
  <IconPencil key="edit" aria-label="Edit" />,
  <IconSettings key="settings" aria-label="Settings" />,
  <IconTrash key="delete" aria-label="Delete" />
];

export default function CardSample() {
  return (
    <Sample title="Card" source="src/components/card.tsx">
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="With a title">
            <Card className="w-full" title="Harmony basics">
              Triads, inversions and cadences.
            </Card>
          </SampleState>
          <SampleState label="Small">
            <Card className="w-full" size="small" title="Harmony basics">
              Triads, inversions and cadences.
            </Card>
          </SampleState>
          <SampleState label="Without a title">
            <Card className="w-full">Triads, inversions and cadences.</Card>
          </SampleState>
          <SampleState label="With actions">
            <Card className="w-full" title="Harmony basics" actions={ACTIONS}>
              Triads, inversions and cadences.
            </Card>
          </SampleState>
          <SampleState label="Long title">
            <Card className="w-full" size="small" title="An introduction to the counterpoint of the Renaissance">
              The title is cut off.
            </Card>
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            title: text('Ear training'),
            children: text('Intervals, chords and scales by ear.'),
            size: choice(['default', 'small']),
            actions: boolean()
          }}
        >
          {({ title, children, size, actions }) => (
            <Card className="w-80" title={title || undefined} size={size} actions={actions ? ACTIONS : undefined}>
              {children}
            </Card>
          )}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
