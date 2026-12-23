import React, { useState } from 'react';
import type { ReactNode } from 'react';
import { Modal } from '../../../modal.tsx';
import type { ModalProps } from '../../../modal.tsx';
import { Button } from '../../../ui/button.tsx';
import { Input } from '../../../input.tsx';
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

type ModalDemoProps = Omit<ModalProps, 'open' | 'onOk' | 'onCancel'> & { buttonLabel: string };

// A button that opens the dialog; OK, Cancel, the close button, Escape and the mask close it again
function ModalDemo({ buttonLabel, children, ...modalProps }: ModalDemoProps) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button variant="outline" onClick={() => setIsOpen(true)}>
        {buttonLabel}
      </Button>
      <Modal {...modalProps} open={isOpen} onOk={() => setIsOpen(false)} onCancel={() => setIsOpen(false)}>
        {children}
      </Modal>
    </>
  );
}

const LESSON_TEXT = 'The lesson "Sonata form" will be copied with all its sections.';

function customFooter(onClose: () => void): ReactNode {
  return (
    <>
      <Button variant="ghost" onClick={onClose}>
        Later
      </Button>
      <Button onClick={onClose}>Got it</Button>
    </>
  );
}

function CustomFooterDemo() {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);
  return (
    <>
      <Button variant="outline" onClick={() => setIsOpen(true)}>
        Custom footer
      </Button>
      <Modal title="New features" open={isOpen} footer={customFooter(close)} onCancel={close}>
        The media library now shows the duration of each recording.
      </Modal>
    </>
  );
}

export default function ModalSample() {
  return (
    <Sample title="Modal" source="src/components/modal.tsx" description="opened from a button">
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Default">
            <ModalDemo buttonLabel="Open" title="Copy lesson">
              {LESSON_TEXT}
            </ModalDemo>
          </SampleState>
          <SampleState label="Centered">
            <ModalDemo buttonLabel="Centered" title="Copy lesson" centered>
              {LESSON_TEXT}
            </ModalDemo>
          </SampleState>
          <SampleState label="Own button texts">
            <ModalDemo buttonLabel="Own texts" title="Copy lesson" okText="Copy" cancelText="Keep">
              {LESSON_TEXT}
            </ModalDemo>
          </SampleState>
          <SampleState label="OK loading, OK disabled">
            <ModalDemo buttonLabel="Loading" title="Copying…" okButtonProps={{ loading: true }}>
              {LESSON_TEXT}
            </ModalDemo>
            <ModalDemo buttonLabel="Disabled" title="Rename lesson" okButtonProps={{ disabled: true }}>
              <Input placeholder="Enter a title" />
            </ModalDemo>
          </SampleState>
          <SampleState label="Custom footer">
            <CustomFooterDemo />
          </SampleState>
          <SampleState label="No footer, not closable by the mask">
            <ModalDemo buttonLabel="No footer" title="About this lesson" footer={null} maskClosable={false}>
              Escape or the close button closes it.
            </ModalDemo>
          </SampleState>
          <SampleState label="Without a title, wide">
            <ModalDemo buttonLabel="Wide" width={800}>
              {LESSON_TEXT}
            </ModalDemo>
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            title: text('Copy lesson'),
            children: text(LESSON_TEXT),
            width: number(520, { min: 200, max: 1200, step: 20 }),
            centered: boolean(),
            closable: boolean(true),
            maskClosable: boolean(true),
            footer: choice(['default', 'none'])
          }}
        >
          {({ title, children, width, centered, closable, maskClosable, footer }) => (
            <ModalDemo
              buttonLabel="Open the dialog"
              title={title || undefined}
              width={width}
              centered={centered}
              closable={closable}
              maskClosable={maskClosable}
              footer={footer === 'none' ? null : undefined}
            >
              {children}
            </ModalDemo>
          )}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
