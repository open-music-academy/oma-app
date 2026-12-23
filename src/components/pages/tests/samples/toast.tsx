import React from 'react';
import { toast } from 'sonner';
import { Button } from '../../../ui/button.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, choice, number, text } from '../sample.tsx';

const KINDS = ['success', 'info', 'warning', 'error', 'loading', 'message'] as const;

type Kind = (typeof KINDS)[number];

type ToastOptions = { description?: string; duration?: number };

function showToast(kind: Kind, message: string, options: ToastOptions = {}) {
  if (kind === 'message') {
    return toast(message, options);
  }
  return toast[kind](message, options);
}

function wait(milliseconds: number) {
  return new Promise<void>(resolve => {
    setTimeout(resolve, milliseconds);
  });
}

export default function ToastSample() {
  return (
    <Sample
      title="Toast"
      source="src/components/ui/sonner.tsx"
      description={
        <>
          the application shows messages with <code>toast</code> from sonner; the Toaster is on every page (top center,
          3 s)
        </>
      }
    >
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Kinds">
            {KINDS.map(kind => (
              <Button key={kind} variant="outline" onClick={() => showToast(kind, `A ${kind} message`)}>
                {kind}
              </Button>
            ))}
          </SampleState>
          <SampleState label="With a description">
            <Button
              variant="outline"
              onClick={() => toast.success('Lesson saved', { description: 'Your students can open it now.' })}
            >
              Show
            </Button>
          </SampleState>
          <SampleState label="With an action">
            <Button
              variant="outline"
              onClick={() =>
                toast('Section deleted', { action: { label: 'Undo', onClick: () => toast.info('Section restored') } })
              }
            >
              Show
            </Button>
          </SampleState>
          <SampleState label="Loading, then success or error">
            <Button
              variant="outline"
              onClick={() =>
                toast.promise(wait(2000), {
                  loading: 'Uploading the recording…',
                  success: 'Recording uploaded',
                  error: 'Upload failed'
                })
              }
            >
              Success
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                toast.promise(
                  wait(2000).then(() => Promise.reject(new Error('Upload failed'))),
                  { loading: 'Uploading the recording…', success: 'Recording uploaded', error: 'Upload failed' }
                )
              }
            >
              Error
            </Button>
          </SampleState>
          <SampleState label="Dismiss all">
            <Button variant="outline" onClick={() => toast.dismiss()}>
              Dismiss
            </Button>
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            kind: choice(KINDS),
            message: text('The document was saved.'),
            description: text(),
            duration: number(3000, { min: 1000, step: 1000 })
          }}
        >
          {({ kind, message, description, duration }) => (
            <Button onClick={() => showToast(kind, message, { description: description || undefined, duration })}>
              Show the toast
            </Button>
          )}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
