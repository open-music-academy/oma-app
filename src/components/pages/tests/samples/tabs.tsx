import React from 'react';
import { Tabs } from '../../../tabs.tsx';
import type { TabsItem } from '../../../tabs.tsx';
import { IconFile, LoadMusicIcon, PlayCircleIcon } from '../../../icons/icons.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, choice, number } from '../sample.tsx';

const SECTIONS = [
  { key: 'score', label: 'Score', icon: <LoadMusicIcon />, text: 'The score of the piece.' },
  { key: 'recording', label: 'Recording', icon: <PlayCircleIcon />, text: 'A recording of the piece.' },
  { key: 'notes', label: 'Notes', icon: <IconFile />, text: 'Notes on the form and the harmony.' }
];

const MANY_INSTRUMENTS = [
  'Piano',
  'Organ',
  'Violin',
  'Viola',
  'Cello',
  'Double bass',
  'Flute',
  'Oboe',
  'Clarinet',
  'Bassoon',
  'Horn',
  'Trumpet'
];

const HIDE_TAB_BAR = () => null;

function sectionItems({ icons = false, disabledKey }: { icons?: boolean; disabledKey?: string } = {}): TabsItem[] {
  return SECTIONS.map(section => ({
    key: section.key,
    label: section.label,
    icon: icons ? section.icon : undefined,
    disabled: section.key === disabledKey,
    children: section.text
  }));
}

function instrumentItems(count: number, { icons = false, disableSecond = false } = {}): TabsItem[] {
  return MANY_INSTRUMENTS.slice(0, count).map((name, index) => ({
    key: name,
    label: name,
    icon: icons ? SECTIONS[index % SECTIONS.length].icon : undefined,
    disabled: disableSecond && index === 1,
    children: `Lessons for ${name.toLowerCase()}.`
  }));
}

export default function TabsSample() {
  return (
    <Sample title="Tabs" source="src/components/tabs.tsx">
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Default">
            <Tabs className="w-full" items={sectionItems()} />
          </SampleState>
          <SampleState label="With icons">
            <Tabs className="w-full" items={sectionItems({ icons: true })} />
          </SampleState>
          <SampleState label="Disabled tab">
            <Tabs className="w-full" items={sectionItems({ disabledKey: 'recording' })} />
          </SampleState>
          <SampleState label="Small">
            <Tabs className="w-full" size="small" items={sectionItems()} />
          </SampleState>
          <SampleState label="More tabs than room (scrolls)">
            <Tabs className="w-full" items={instrumentItems(MANY_INSTRUMENTS.length)} defaultActiveKey="Cello" />
          </SampleState>
          <SampleState label="Tab bar hidden">
            <Tabs className="w-full" items={sectionItems()} renderTabBar={HIDE_TAB_BAR} />
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            count: number(4, { min: 1, max: MANY_INSTRUMENTS.length }),
            size: choice(['middle', 'small']),
            icons: boolean(),
            disableSecond: boolean(),
            hideTabBar: boolean()
          }}
        >
          {({ count, size, icons, disableSecond, hideTabBar }) => (
            // A changed number of tabs mounts them anew, so that the chosen tab is one that exists
            <Tabs
              key={count}
              className="w-full"
              size={size}
              items={instrumentItems(count, { icons, disableSecond })}
              renderTabBar={hideTabBar ? HIDE_TAB_BAR : undefined}
            />
          )}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
