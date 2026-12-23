import React from 'react';
import { Tooltip } from '../../../tooltip.tsx';
import { Button } from '../../../ui/button.tsx';
import { IconInfoCircle } from '../../../icons/icons.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, choice, text } from '../sample.tsx';

const SIDES = ['top', 'bottom', 'left', 'right'] as const;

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

export default function TooltipSample() {
  return (
    <Sample
      title="Tooltip"
      source="src/components/tooltip.tsx"
      description="opens on hover and on visible focus (keyboard), after 0.1 s"
    >
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Placements">
            {SIDES.map(side => (
              <Tooltip key={side} title={`Shown at the ${side}`} placement={side}>
                <Button variant="outline">{side}</Button>
              </Tooltip>
            ))}
          </SampleState>
          <SampleState label="On a disabled button">
            <Tooltip title="Only editors can publish">
              <Button disabled>Publish</Button>
            </Tooltip>
          </SampleState>
          <SampleState label="On an icon and on text">
            <Tooltip title="More about this lesson">
              <IconInfoCircle className="text-lg" aria-label="Information" />
            </Tooltip>
            <Tooltip title="A sequence of whole and half steps">
              <span className="underline decoration-dotted">Scale</span>
            </Tooltip>
          </SampleState>
          <SampleState label="Empty title (no tooltip)">
            <Tooltip title="">
              <Button variant="outline">Hover me</Button>
            </Tooltip>
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            title: text('Save the document'),
            placement: choice(PLACEMENTS),
            disabled: boolean()
          }}
        >
          {({ title, placement, disabled }) => (
            <Tooltip title={title} placement={placement}>
              <Button disabled={disabled}>Save</Button>
            </Tooltip>
          )}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
