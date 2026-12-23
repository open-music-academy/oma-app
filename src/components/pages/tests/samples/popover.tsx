import React from 'react';
import { Popover } from '../../../popover.tsx';
import { Button } from '../../../ui/button.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, choice, text } from '../sample.tsx';

const PLACEMENTS = [
  'top',
  'bottom',
  'left',
  'right',
  'topLeft',
  'topRight',
  'bottomLeft',
  'bottomRight',
  'leftTop',
  'leftBottom',
  'rightTop',
  'rightBottom'
] as const;

const CONTENT = <p className="m-0">A violin has four strings, tuned in fifths: G, D, A and E.</p>;

export default function PopoverSample() {
  return (
    <Sample
      title="Popover"
      source="src/components/popover.tsx"
      description="content in a floating panel, opened on hover (default) or on click"
    >
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="On hover">
            <Popover content={CONTENT}>
              <Button variant="outline">Hover me</Button>
            </Popover>
          </SampleState>
          <SampleState label="On click">
            <Popover content={CONTENT} trigger="click">
              <Button variant="outline">Click me</Button>
            </Popover>
          </SampleState>
          <SampleState label="With a title">
            <Popover title="Violin" content={CONTENT} trigger="click" placement="bottom">
              <Button variant="outline">Details</Button>
            </Popover>
          </SampleState>
          <SampleState label="Disabled">
            <Popover content={CONTENT} trigger="click" disabled>
              <Button variant="outline">Does not open</Button>
            </Popover>
          </SampleState>
          <SampleState label="On text">
            <Popover content={CONTENT}>
              <span className="underline decoration-dotted">Violin</span>
            </Popover>
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            title: text('Violin'),
            content: text('A violin has four strings, tuned in fifths.'),
            trigger: choice(['hover', 'click']),
            placement: choice(PLACEMENTS),
            disabled: boolean()
          }}
        >
          {({ title, content, trigger, placement, disabled }) => (
            <Popover
              title={title || undefined}
              content={content}
              trigger={trigger}
              placement={placement}
              disabled={disabled}
            >
              <Button variant="outline">Open</Button>
            </Popover>
          )}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
