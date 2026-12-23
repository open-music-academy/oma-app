import React from 'react';
import { ButtonGroup } from '../../../button-group.tsx';
import { Dropdown } from '../../../dropdown.tsx';
import type { DropdownItem } from '../../../dropdown.tsx';
import { Button } from '../../../ui/button.tsx';
import { ChevronDownIcon, PencilIcon, PlusIcon, TrashIcon } from '../../../icons/icons.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, choice, number } from '../sample.tsx';

const VARIANTS = ['outline', 'default', 'secondary', 'destructive'] as const;
const SIZES = ['default', 'xs', 'sm', 'lg'] as const;
const LABELS = ['Lessons', 'Scores', 'Recordings', 'Exercises', 'Notes'];

const SAVE_OPTIONS: DropdownItem[] = [
  { key: 'save-as-draft', label: 'Save as draft' },
  { key: 'save-and-publish', label: 'Save and publish' }
];

export default function ButtonGroupSample() {
  return (
    <Sample
      title="ButtonGroup"
      source="src/components/button-group.tsx"
      description="buttons joined into one control, only the outer corners rounded"
    >
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Default">
            <ButtonGroup>
              <Button variant="outline">Lessons</Button>
              <Button variant="outline">Scores</Button>
              <Button variant="outline">Recordings</Button>
            </ButtonGroup>
          </SampleState>
          <SampleState label="Split button">
            <ButtonGroup>
              <Button>Save</Button>
              <Dropdown items={SAVE_OPTIONS}>
                <Button size="icon" aria-label="More save options">
                  <ChevronDownIcon />
                </Button>
              </Dropdown>
            </ButtonGroup>
          </SampleState>
          <SampleState label="Icon buttons">
            <ButtonGroup>
              <Button variant="outline" size="icon" aria-label="Add">
                <PlusIcon />
              </Button>
              <Button variant="outline" size="icon" aria-label="Edit">
                <PencilIcon />
              </Button>
              <Button variant="outline" size="icon" aria-label="Delete">
                <TrashIcon />
              </Button>
            </ButtonGroup>
          </SampleState>
          <SampleState label="With a disabled button">
            <ButtonGroup>
              <Button variant="outline">Previous</Button>
              <Button variant="outline" disabled>
                Next
              </Button>
            </ButtonGroup>
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            count: number(3, { min: 1, max: 5 }),
            variant: choice(VARIANTS),
            size: choice(SIZES),
            disabled: boolean()
          }}
        >
          {({ count, variant, size, disabled }) => (
            <ButtonGroup>
              {LABELS.slice(0, count).map(label => (
                <Button key={label} variant={variant} size={size} disabled={disabled}>
                  {label}
                </Button>
              ))}
            </ButtonGroup>
          )}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
