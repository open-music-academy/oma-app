import React, { useState } from 'react';
import type { ComponentProps } from 'react';
import { Drawer } from '../../../drawer.tsx';
import { Button } from '../../../ui/button.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, choice, number, text } from '../sample.tsx';

type DrawerDemoProps = Omit<ComponentProps<typeof Drawer>, 'open' | 'onClose'> & { buttonLabel: string };

const INSTRUMENTS = ['Piano', 'Violin', 'Cello', 'Flute', 'Clarinet', 'Trumpet', 'Harp', 'Guitar', 'Drums', 'Organ'];

// A button that opens the drawer; Escape and a click on the mask close it
function DrawerDemo({ buttonLabel, ...drawerProps }: DrawerDemoProps) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button variant="outline" onClick={() => setIsOpen(true)}>
        {buttonLabel}
      </Button>
      <Drawer {...drawerProps} open={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
}

function longContent(count: number) {
  return (
    <ul className="m-0 ps-5">
      {Array.from({ length: count }, (_, index) => (
        <li key={index} className="mb-3">
          {INSTRUMENTS[index % INSTRUMENTS.length]}: lesson {Math.floor(index / INSTRUMENTS.length) + 1}
        </li>
      ))}
    </ul>
  );
}

export default function DrawerSample() {
  return (
    <Sample
      title="Drawer"
      source="src/components/drawer.tsx"
      description="opened from a button; Escape or a click on the mask closes it"
    >
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Right (default)">
            <DrawerDemo buttonLabel="Open on the right" title="Lesson settings">
              The settings of the lesson.
            </DrawerDemo>
          </SampleState>
          <SampleState label="Left">
            <DrawerDemo buttonLabel="Open on the left" title="Lesson settings" placement="left">
              The settings of the lesson.
            </DrawerDemo>
          </SampleState>
          <SampleState label="Long content (scrolls)">
            <DrawerDemo buttonLabel="Long content" title="All lessons">
              {longContent(40)}
            </DrawerDemo>
          </SampleState>
          <SampleState label="Without a title">
            <DrawerDemo buttonLabel="No title">The header row stays, empty.</DrawerDemo>
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            title: text('Instruments'),
            placement: choice(['right', 'left']),
            items: number(5, { min: 0, max: 60 })
          }}
        >
          {({ title, placement, items }) => (
            <DrawerDemo buttonLabel="Open the drawer" title={title || undefined} placement={placement}>
              {longContent(items)}
            </DrawerDemo>
          )}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
