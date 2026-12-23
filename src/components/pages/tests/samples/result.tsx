import React from 'react';
import { Result } from '../../../result.tsx';
import { Button } from '../../../ui/button.tsx';
import { IconMoodSmile } from '../../../icons/icons.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, choice, text } from '../sample.tsx';

const STATUSES = ['success', 'error', 'info', 'warning'] as const;

const EXTRA = [
  <Button key="open">Open the lesson</Button>,
  <Button key="back" variant="outline">
    Back
  </Button>
];

export default function ResultSample() {
  return (
    <Sample
      title="Result"
      source="src/components/result.tsx"
      description="a large status icon, a title, a subtitle and actions, centered"
    >
      <SampleSection title="States">
        <SampleStates>
          {STATUSES.map(status => (
            <SampleState key={status} label={status}>
              <Result className="w-full" status={status} title={`A ${status} result`} />
            </SampleState>
          ))}
          <SampleState label="With a subtitle and actions">
            <Result
              className="w-full"
              status="success"
              title="Lesson saved"
              subTitle="Your students can open it now."
              extra={EXTRA}
            />
          </SampleState>
          <SampleState label="A custom icon">
            <Result className="w-full" icon={<IconMoodSmile />} title="Well played" />
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            status: choice(STATUSES),
            title: text('The document was published'),
            subTitle: text('It is visible to everyone.'),
            extra: boolean(true),
            customIcon: boolean()
          }}
        >
          {({ status, title, subTitle, extra, customIcon }) => (
            <Result
              className="w-full"
              status={status}
              icon={customIcon ? <IconMoodSmile /> : undefined}
              title={title}
              subTitle={subTitle}
              extra={extra ? EXTRA : undefined}
            />
          )}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
