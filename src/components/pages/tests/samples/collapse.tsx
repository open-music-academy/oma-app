import React from 'react';
import { Collapse } from '../../../collapse.tsx';
import type { CollapseItem } from '../../../collapse.tsx';
import { Button } from '../../../ui/button.tsx';
import { IconPencil } from '../../../icons/icons.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, choice } from '../sample.tsx';

const ITEMS: CollapseItem[] = [
  { key: 'scales', label: 'Scales', children: 'Major and minor scales in all keys.' },
  { key: 'chords', label: 'Chords', children: 'Triads, seventh chords and their inversions.' },
  { key: 'rhythm', label: 'Rhythm', children: 'Meter, syncopation and polyrhythm.' }
];

const ITEMS_WITH_EXTRA: CollapseItem[] = ITEMS.map(item => ({
  ...item,
  extra: (
    // The header toggles the panel on a click, so the button stops the click
    <Button size="icon-xs" variant="ghost" aria-label="Edit" onClick={event => event.stopPropagation()}>
      <IconPencil />
    </Button>
  )
}));

const ITEMS_WITH_DISABLED: CollapseItem[] = [ITEMS[0], { ...ITEMS[1], collapsible: 'disabled' }, ITEMS[2]];

export default function CollapseSample() {
  return (
    <Sample
      title="Collapse"
      source="src/components/collapse.tsx"
      description="a panel's content is rendered at its first opening and kept"
    >
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Default, one open">
            <Collapse className="w-full" items={ITEMS} defaultActiveKey="scales" />
          </SampleState>
          <SampleState label="Accordion">
            <Collapse className="w-full" items={ITEMS} accordion defaultActiveKey="chords" />
          </SampleState>
          <SampleState label="Ghost">
            <Collapse className="w-full" items={ITEMS} ghost />
          </SampleState>
          <SampleState label="Ghost, flush header and content (history panels)">
            <Collapse className="w-full" items={ITEMS} ghost flushHeader flushContent defaultActiveKey="scales" />
          </SampleState>
          <SampleState label="Small">
            <Collapse className="w-full" items={ITEMS} size="small" />
          </SampleState>
          <SampleState label="A disabled panel">
            <Collapse className="w-full" items={ITEMS_WITH_DISABLED} />
          </SampleState>
          <SampleState label="Extra, arrow at the end">
            <Collapse className="w-full" items={ITEMS_WITH_EXTRA} expandIconPosition="end" />
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            accordion: boolean(),
            ghost: boolean(),
            size: choice(['middle', 'small']),
            expandIconPosition: choice(['start', 'end']),
            collapsible: choice(['all', 'header', 'icon', 'disabled']),
            extra: boolean(),
            flushHeader: boolean(),
            flushContent: boolean()
          }}
        >
          {({ accordion, ghost, size, expandIconPosition, collapsible, extra, flushHeader, flushContent }) => (
            <Collapse
              className="w-full"
              items={extra ? ITEMS_WITH_EXTRA : ITEMS}
              defaultActiveKey="scales"
              accordion={accordion}
              ghost={ghost}
              size={size}
              expandIconPosition={expandIconPosition}
              collapsible={collapsible === 'all' ? undefined : collapsible}
              flushHeader={flushHeader}
              flushContent={flushContent}
            />
          )}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
