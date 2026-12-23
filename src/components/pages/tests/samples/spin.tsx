import React from 'react';
import { Spin } from '../../../spin.tsx';
import {
  Playground,
  Sample,
  SampleSection,
  SampleState,
  SampleStates,
  boolean,
  choice,
  number,
  text
} from '../sample.tsx';

const SIZES = ['small', 'default', 'large'] as const;

function Content() {
  return (
    <div className="rounded-lg border border-border bg-background-light p-4">
      <p className="mt-0">Lesson 3: Intervals</p>
      <p className="mb-0 text-foreground-secondary">Seconds, thirds, fourths and fifths.</p>
    </div>
  );
}

export default function SpinSample() {
  return (
    <Sample
      title="Spin"
      source="src/components/spin.tsx"
      description="a loading indicator, alone or over content (dimmed, with an optional tip)"
    >
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Sizes">
            {SIZES.map(size => (
              <Spin key={size} size={size} />
            ))}
          </SampleState>
          <SampleState label="Over content, with a tip">
            <Spin className="w-full" tip="Loading…">
              <Content />
            </Spin>
          </SampleState>
          <SampleState label="Over content, not spinning">
            <Spin className="w-full" spinning={false}>
              <Content />
            </Spin>
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            size: choice(SIZES, 'default'),
            spinning: boolean(true),
            delay: number(0, { min: 0, step: 500 }),
            tip: text('Loading…'),
            content: boolean(true)
          }}
        >
          {({ size, spinning, delay, tip, content }) =>
            content ? (
              <Spin className="w-full" size={size} spinning={spinning} delay={delay} tip={tip || undefined}>
                <Content />
              </Spin>
            ) : (
              <Spin size={size} spinning={spinning} delay={delay} />
            )
          }
        </Playground>
      </SampleSection>
    </Sample>
  );
}
