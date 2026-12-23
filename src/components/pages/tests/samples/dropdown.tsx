import React, { useState } from 'react';
import { Dropdown } from '../../../dropdown.tsx';
import type { DropdownItem } from '../../../dropdown.tsx';
import type { Placement } from '../../../placement.ts';
import { Button } from '../../../ui/button.tsx';
import { IconChevronDown, IconCopy, IconDownload, IconPencil, IconSettings, IconTrash } from '../../../icons/icons.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, choice } from '../sample.tsx';

const PLACEMENTS = [
  'bottomLeft',
  'bottom',
  'bottomRight',
  'topLeft',
  'top',
  'topRight',
  'left',
  'right'
] as const satisfies readonly Placement[];

const PLAIN_ITEMS: DropdownItem[] = [
  { key: 'piano', label: 'Piano' },
  { key: 'violin', label: 'Violin' },
  { key: 'flute', label: 'Flute' }
];

const ICON_ITEMS: DropdownItem[] = [
  { key: 'edit', label: 'Edit', icon: <IconPencil /> },
  { key: 'duplicate', label: 'Duplicate', icon: <IconCopy /> },
  { key: 'download', label: 'Download', icon: <IconDownload /> },
  { type: 'divider' },
  { key: 'delete', label: 'Delete', icon: <IconTrash />, danger: true }
];

const DISABLED_ITEMS: DropdownItem[] = [
  { key: 'edit', label: 'Edit' },
  { key: 'publish', label: 'Publish (no permission)', disabled: true },
  { key: 'delete', label: 'Delete', danger: true }
];

const SUBMENU_ITEMS: DropdownItem[] = [
  { key: 'lesson', label: 'Lesson' },
  {
    key: 'instrument',
    label: 'Instrument',
    children: [
      { key: 'strings', label: 'Strings', children: PLAIN_ITEMS.slice(1, 2) },
      { key: 'keyboard', label: 'Keyboard' },
      { key: 'woodwind', label: 'Woodwind' }
    ]
  }
];

function DropdownDemo({
  items,
  label,
  placement,
  disabled = false
}: {
  items: DropdownItem[];
  label: string;
  placement?: Placement;
  disabled?: boolean;
}) {
  const [chosenKey, setChosenKey] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-start gap-2">
      <Dropdown items={items} placement={placement} disabled={disabled} onSelect={setChosenKey}>
        <Button variant="outline" disabled={disabled}>
          {label}
          <IconChevronDown />
        </Button>
      </Dropdown>
      <span className="text-xs text-foreground-secondary">Chosen: {chosenKey ?? '–'}</span>
    </div>
  );
}

export default function DropdownSample() {
  return (
    <Sample title="Dropdown" source="src/components/dropdown.tsx" description="a menu that opens from a button">
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Plain items">
            <DropdownDemo items={PLAIN_ITEMS} label="Instrument" />
          </SampleState>
          <SampleState label="Icons, divider, danger">
            <DropdownDemo items={ICON_ITEMS} label="Actions" />
          </SampleState>
          <SampleState label="Disabled item">
            <DropdownDemo items={DISABLED_ITEMS} label="Document" />
          </SampleState>
          <SampleState label="Submenus">
            <DropdownDemo items={SUBMENU_ITEMS} label="Add" />
          </SampleState>
          <SampleState label="Disabled">
            <DropdownDemo items={PLAIN_ITEMS} label="Instrument" disabled />
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            placement: choice(PLACEMENTS),
            icons: boolean(true),
            danger: boolean(true),
            submenu: boolean(),
            disabled: boolean()
          }}
        >
          {({ placement, icons, danger, submenu, disabled }) => {
            const items: DropdownItem[] = [
              { key: 'settings', label: 'Settings', icon: icons ? <IconSettings /> : undefined },
              { key: 'duplicate', label: 'Duplicate', icon: icons ? <IconCopy /> : undefined },
              ...(submenu ? SUBMENU_ITEMS.slice(1) : []),
              ...(danger
                ? [
                    { type: 'divider' } as const,
                    { key: 'delete', label: 'Delete', icon: icons ? <IconTrash /> : undefined, danger: true }
                  ]
                : [])
            ];
            return <DropdownDemo items={items} label="Options" placement={placement} disabled={disabled} />;
          }}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
