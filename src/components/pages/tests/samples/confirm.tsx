import React, { useState } from 'react';
import { confirm, info, useModal } from '../../../confirm.tsx';
import type { ConfirmConfig } from '../../../confirm.tsx';
import { Button } from '../../../ui/button.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, choice, text } from '../sample.tsx';

const DELETE_CONFIG: ConfirmConfig = {
  title: 'Are you sure?',
  content: 'The lesson "Sonata form" will be deleted.',
  okText: 'Delete',
  okType: 'danger',
  cancelText: 'Cancel'
};

function wait(milliseconds: number) {
  return new Promise<void>(resolve => {
    setTimeout(resolve, milliseconds);
  });
}

// A button that opens a dialog and the result of the last one under it
function ConfirmDemo({
  buttonLabel,
  open,
  config
}: {
  buttonLabel: string;
  open: (config: ConfirmConfig) => unknown;
  config: ConfirmConfig;
}) {
  const [result, setResult] = useState('–');
  return (
    <div className="flex flex-col items-start gap-2">
      <Button
        variant="outline"
        onClick={() =>
          open({
            ...config,
            onOk: () => {
              setResult('OK');
              return config.onOk?.();
            },
            onCancel: () => {
              setResult('Cancel');
              return config.onCancel?.();
            }
          })
        }
      >
        {buttonLabel}
      </Button>
      <span className="text-xs text-foreground-secondary">Last result: {result}</span>
    </div>
  );
}

// The dialogs of `useModal` render as part of this component, with its contexts
function UseModalDemo() {
  const [modal, contextHolder] = useModal();
  return (
    <>
      <ConfirmDemo
        buttonLabel="useModal().confirm"
        open={modal.confirm}
        config={{ title: 'Discard changes?', content: 'The changes to this lesson are not saved.' }}
      />
      {contextHolder}
    </>
  );
}

function UpdateDemo() {
  return (
    <Button
      variant="outline"
      onClick={() => {
        const handle = info({
          title: 'Uploading recording…',
          content: 'Please wait.',
          okButtonProps: { loading: true }
        });
        setTimeout(() => {
          handle.update({
            title: 'Upload finished',
            content: 'The recording is in the media library.',
            okButtonProps: {}
          });
        }, 1500);
      }}
    >
      Update after 1.5 s
    </Button>
  );
}

export default function ConfirmSample() {
  return (
    <Sample
      title="Confirm"
      source="src/components/confirm.tsx"
      description="confirm, info and useModal, opened from a button"
    >
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="confirm">
            <ConfirmDemo
              buttonLabel="Confirm"
              open={confirm}
              config={{ title: 'Publish the lesson?', content: 'Everyone will be able to see it.' }}
            />
          </SampleState>
          <SampleState label="okType danger">
            <ConfirmDemo buttonLabel="Delete" open={confirm} config={DELETE_CONFIG} />
          </SampleState>
          <SampleState label="info">
            <ConfirmDemo
              buttonLabel="Info"
              open={info}
              config={{ title: 'Lesson copied', content: 'The copy is in your dashboard.' }}
            />
          </SampleState>
          <SampleState label="onOk returns a promise">
            <ConfirmDemo buttonLabel="Slow OK" open={confirm} config={{ ...DELETE_CONFIG, onOk: () => wait(1500) }} />
          </SampleState>
          <SampleState label="useModal">
            <UseModalDemo />
          </SampleState>
          <SampleState label="update">
            <UpdateDemo />
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            function: choice(['confirm', 'info']),
            title: text('Discard changes?'),
            content: text('The changes to this lesson are not saved.'),
            okText: text('OK'),
            okType: choice(['primary', 'danger']),
            slowOk: boolean()
          }}
        >
          {values => (
            <ConfirmDemo
              buttonLabel="Open the dialog"
              open={values.function === 'info' ? info : confirm}
              config={{
                title: values.title,
                content: values.content,
                okText: values.okText || undefined,
                okType: values.okType,
                onOk: values.slowOk ? () => wait(1500) : undefined
              }}
            />
          )}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
