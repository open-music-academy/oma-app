import React from 'react';
import { Paragraph, Text } from '../../../typography.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, choice, text } from '../sample.tsx';

const COPY_TOOLTIPS: [string, string] = ['Copy the link', 'Link copied'];

export default function TypographySample() {
  return (
    <Sample title="Typography" source="src/components/typography.tsx" description="Text and Paragraph">
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Text">
            <Text>Moonlight Sonata</Text>
          </SampleState>
          <SampleState label="Strong">
            <Text strong>Moonlight Sonata</Text>
          </SampleState>
          <SampleState label="Secondary">
            <Text type="secondary">3 movements</Text>
          </SampleState>
          <SampleState label="Code">
            <Text code>C#m</Text>
            <Text strong code>
              op. 27
            </Text>
          </SampleState>
          <SampleState label="Paragraph">
            <Paragraph className="mb-0">A lesson on the sonata form, with scores and recordings.</Paragraph>
          </SampleState>
          <SampleState label="Paragraph, copyable">
            <Paragraph className="mb-0" copyable={{ text: 'https://example.com/lessons/sonata-form' }}>
              https://example.com/lessons/sonata-form
            </Paragraph>
          </SampleState>
          <SampleState label="Copyable, own tooltips">
            <Paragraph
              className="mb-0"
              copyable={{ text: 'https://example.com/lessons/fugue', tooltips: COPY_TOOLTIPS }}
            >
              https://example.com/lessons/fugue
            </Paragraph>
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            component: choice(['Text', 'Paragraph']),
            children: text('The Well-Tempered Clavier'),
            strong: boolean(),
            code: boolean(),
            secondary: boolean(),
            copyable: boolean()
          }}
        >
          {({ component, children, strong, code, secondary, copyable }) => {
            const textElement = (
              <Text strong={strong} code={code} type={secondary ? 'secondary' : undefined}>
                {children}
              </Text>
            );
            return component === 'Paragraph' ? (
              <Paragraph className="mb-0" copyable={copyable ? { text: children } : undefined}>
                {textElement}
              </Paragraph>
            ) : (
              textElement
            );
          }}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
