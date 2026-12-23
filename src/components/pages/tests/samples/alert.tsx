import React from 'react';
import { Alert } from '../../../alert.tsx';
import type { AlertType } from '../../../alert.tsx';
import { Button } from '../../../ui/button.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, choice, text } from '../sample.tsx';

const TYPES: readonly AlertType[] = ['info', 'success', 'warning', 'error'];

export default function AlertSample() {
  return (
    <Sample title="Alert" source="src/components/alert.tsx">
      <SampleSection title="States">
        <SampleStates>
          {TYPES.map(type => (
            <SampleState key={type} label={type}>
              <Alert type={type} message={`An ${type} message`} showIcon />
            </SampleState>
          ))}
          <SampleState label="With a description">
            <Alert
              type="warning"
              message="Unsaved changes"
              description="Save the document before you leave."
              showIcon
            />
          </SampleState>
          <SampleState label="Closable, with an action">
            <Alert
              message="A new version is available"
              closable
              action={
                <Button size="sm" variant="outline">
                  Reload
                </Button>
              }
            />
          </SampleState>
          <SampleState label="Banner">
            <Alert type="info" message="Maintenance on Sunday" banner showIcon />
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            message: text('The document was saved.'),
            description: text(),
            type: choice(['info', 'success', 'warning', 'error']),
            showIcon: boolean(true),
            closable: boolean(),
            banner: boolean()
          }}
        >
          {({ message, description, type, showIcon, closable, banner }) => (
            <Alert
              className="w-full"
              message={message}
              description={description || undefined}
              type={type}
              showIcon={showIcon}
              closable={closable}
              banner={banner}
            />
          )}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
