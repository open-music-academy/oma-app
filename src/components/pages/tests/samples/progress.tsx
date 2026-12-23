import React from 'react';
import { Progress } from '../../../progress.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, choice, number } from '../sample.tsx';

export default function ProgressSample() {
  return (
    <Sample
      title="Progress"
      source="src/components/progress.tsx"
      description="a line progress bar; green at 100 %, red for status exception"
    >
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Normal">
            <Progress percent={0} />
            <Progress percent={30} />
            <Progress percent={70} />
          </SampleState>
          <SampleState label="Success (100 % or status success)">
            <Progress percent={100} />
            <Progress percent={60} status="success" />
          </SampleState>
          <SampleState label="Exception">
            <Progress percent={45} status="exception" />
          </SampleState>
          <SampleState label="Small">
            <Progress percent={50} size="small" />
          </SampleState>
          <SampleState label="Without info, square">
            <Progress percent={50} showInfo={false} />
            <Progress percent={50} strokeLinecap="square" />
          </SampleState>
          <SampleState label="Custom color">
            <Progress percent={80} strokeColor="var(--oma-warning)" />
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            percent: number(40, { min: 0, max: 100, step: 5 }),
            status: choice(['normal', 'success', 'exception', 'active']),
            showInfo: boolean(true),
            size: choice(['default', 'small']),
            strokeLinecap: choice(['round', 'square'])
          }}
        >
          {({ percent, status, showInfo, size, strokeLinecap }) => (
            <Progress percent={percent} status={status} showInfo={showInfo} size={size} strokeLinecap={strokeLinecap} />
          )}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
