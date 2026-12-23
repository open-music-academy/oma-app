import React from 'react';
import { Badge } from '../../../badge.tsx';
import { BellIcon } from '../../../icons/icons.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, choice, number } from '../sample.tsx';

function Square() {
  return <span className="block size-10 rounded-md border border-border bg-background-light" />;
}

export default function BadgeSample() {
  return (
    <Sample
      title="Badge"
      source="src/components/badge.tsx"
      description="a count or a dot at the corner of its children, or on its own"
    >
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Count">
            <Badge count={5}>
              <Square />
            </Badge>
            <Badge count={42}>
              <Square />
            </Badge>
          </SampleState>
          <SampleState label="Overflow (above 99, or overflowCount)">
            <Badge count={120}>
              <Square />
            </Badge>
            <Badge count={12} overflowCount={9}>
              <Square />
            </Badge>
          </SampleState>
          <SampleState label="Dot">
            <Badge dot count={1}>
              <BellIcon className="text-xl" />
            </Badge>
            <Badge dot count={1} offset={[-2, 2]}>
              <BellIcon className="text-xl" />
            </Badge>
          </SampleState>
          <SampleState label="Small">
            <Badge size="small" count={3}>
              <Square />
            </Badge>
            <Badge size="small" count={3} />
          </SampleState>
          <SampleState label="On its own">
            <Badge count={7} />
            <Badge count={128} />
          </SampleState>
          <SampleState label="Count 0 (shows nothing)">
            <Badge count={0}>
              <Square />
            </Badge>
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            count: number(5, { min: 0 }),
            dot: boolean(),
            size: choice(['default', 'small']),
            overflowCount: number(99, { min: 1 }),
            children: boolean(true)
          }}
        >
          {({ count, dot, size, overflowCount, children }) => (
            <Badge count={count} dot={dot} size={size} overflowCount={overflowCount}>
              {children ? <Square /> : undefined}
            </Badge>
          )}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
