import React from 'react';
import { FloatButton } from '../../../float-button.tsx';
import { IconHeart, IconTextCaption, IconPencil, IconWorldUpload } from '../../../icons/icons.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, number } from '../sample.tsx';

// The group is fixed at the bottom right of the window; here it stays in its place in the page
const IN_PLACE = { position: 'static' } as const;

const BUTTONS = [
  { key: 'favorite', icon: <IconHeart />, tooltip: 'Add to favorites' },
  { key: 'publish', icon: <IconWorldUpload size="1.1em" stroke={1} />, tooltip: 'Publish' },
  { key: 'inputs', icon: <IconTextCaption />, tooltip: 'Inputs' },
  { key: 'edit', icon: <IconPencil />, tooltip: 'Edit' }
];

export default function FloatButtonSample() {
  return (
    <Sample
      title="FloatButton"
      source="src/components/float-button.tsx"
      description="shown in place here; in the application the group is fixed at the bottom right"
    >
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Group with tooltips">
            <FloatButton.Group style={IN_PLACE}>
              {BUTTONS.slice(0, 3).map(button => (
                <FloatButton key={button.key} icon={button.icon} tooltip={button.tooltip} />
              ))}
            </FloatButton.Group>
          </SampleState>
          <SampleState label="Single button">
            <FloatButton.Group style={IN_PLACE}>
              <FloatButton icon={<IconPencil />} tooltip="Edit" />
            </FloatButton.Group>
          </SampleState>
          <SampleState label="With a badge dot">
            <FloatButton.Group style={IN_PLACE}>
              <FloatButton icon={<IconTextCaption />} tooltip="Unsaved inputs" badge={{ dot: true }} />
            </FloatButton.Group>
          </SampleState>
          <SampleState label="Blinking three times (pending input)">
            <FloatButton.Group style={IN_PLACE}>
              <FloatButton icon={<IconTextCaption />} tooltip="Unsaved inputs" badge={{ dot: true }} blink />
            </FloatButton.Group>
          </SampleState>
          <SampleState label="Disabled">
            <FloatButton.Group style={IN_PLACE}>
              <FloatButton icon={<IconHeart />} tooltip="Log in to add favorites" disabled />
              <FloatButton icon={<IconPencil />} tooltip="Edit" />
            </FloatButton.Group>
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            count: number(3, { min: 1, max: 4 }),
            tooltip: boolean(true),
            badge: boolean(),
            disabled: boolean(),
            blink: boolean()
          }}
        >
          {({ count, tooltip, badge, disabled, blink }) => (
            <FloatButton.Group style={IN_PLACE}>
              {BUTTONS.slice(0, count).map((button, index) => {
                const isLast = index === count - 1;
                return (
                  <FloatButton
                    key={button.key}
                    icon={button.icon}
                    tooltip={tooltip ? button.tooltip : undefined}
                    badge={badge && isLast ? { dot: true } : undefined}
                    disabled={disabled && isLast}
                    blink={blink && isLast}
                  />
                );
              })}
            </FloatButton.Group>
          )}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
