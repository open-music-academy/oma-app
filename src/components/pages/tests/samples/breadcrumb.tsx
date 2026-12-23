import React from 'react';
import { Breadcrumb } from '../../../breadcrumb.tsx';
import type { BreadcrumbItem } from '../../../breadcrumb.tsx';
import { HouseIcon } from '../../../icons/icons.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, number } from '../sample.tsx';

// Anchors that are not on the page, so that a click neither leaves the page nor scrolls it
const LEVELS = [
  { title: 'Home', href: '#home' },
  { title: 'Lessons', href: '#lessons' },
  { title: 'Harmony', href: '#harmony' },
  { title: 'Cadences', href: '#cadences' },
  { title: 'Plagal cadence', href: '#plagal-cadence' }
];

const HOME_ICON_TITLE = (
  <span className="inline-flex items-center gap-1">
    <HouseIcon />
    Home
  </span>
);

const LINKED: BreadcrumbItem[] = [
  { title: 'Home', href: '#home' },
  { title: 'Lessons', href: '#lessons' },
  { title: 'Harmony' }
];

export default function BreadcrumbSample() {
  return (
    <Sample title="Breadcrumb" source="src/components/breadcrumb.tsx">
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Links, last item plain">
            <Breadcrumb items={LINKED} />
          </SampleState>
          <SampleState label="Without links">
            <Breadcrumb items={[{ title: 'Lessons' }, { title: 'Harmony' }]} />
          </SampleState>
          <SampleState label="One item">
            <Breadcrumb items={[{ title: 'Lessons' }]} />
          </SampleState>
          <SampleState label="With an icon">
            <Breadcrumb items={[{ title: HOME_ICON_TITLE, href: '#home' }, { title: 'Lessons' }]} />
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            depth: number(3, { min: 1, max: 5 }),
            links: boolean(true),
            icon: boolean()
          }}
        >
          {({ depth, links, icon }) => (
            <Breadcrumb
              items={LEVELS.slice(0, depth).map((level, index) => ({
                title: icon && index === 0 ? HOME_ICON_TITLE : level.title,
                href: links && index < depth - 1 ? level.href : undefined
              }))}
            />
          )}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
