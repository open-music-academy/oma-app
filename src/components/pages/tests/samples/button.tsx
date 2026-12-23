import React from 'react';
import { Button } from '../../../ui/button.tsx';
import { IconPlus, IconTrash } from '../../../icons/icons.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, choice, text } from '../sample.tsx';

const VARIANTS = ['default', 'outline', 'secondary', 'ghost', 'destructive', 'destructive-solid', 'link'] as const;
const SIZES = ['default', 'xs', 'sm', 'lg'] as const;

export default function ButtonSample() {
  return (
    <Sample
      title="Button"
      source="src/components/ui/button.tsx"
      description="shadcn/ui's button in antd's look (D-060)"
    >
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Variants">
            {VARIANTS.map(variant => (
              <Button key={variant} variant={variant}>
                {variant}
              </Button>
            ))}
          </SampleState>
          <SampleState label="Disabled">
            <Button disabled>Default</Button>
            <Button variant="outline" disabled>
              Outline
            </Button>
          </SampleState>
          <SampleState label="Sizes">
            {SIZES.map(size => (
              <Button key={size} variant="outline" size={size}>
                {size}
              </Button>
            ))}
          </SampleState>
          <SampleState label="With an icon">
            <Button>
              <IconPlus />
              Create
            </Button>
            <Button variant="outline" size="icon" aria-label="Delete">
              <IconTrash />
            </Button>
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            children: text('Save'),
            variant: choice(VARIANTS),
            size: choice(SIZES),
            disabled: boolean(),
            icon: boolean()
          }}
        >
          {({ children, variant, size, disabled, icon }) => (
            <Button variant={variant} size={size} disabled={disabled}>
              {icon ? <IconPlus /> : null}
              {children}
            </Button>
          )}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
