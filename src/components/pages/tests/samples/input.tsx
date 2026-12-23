import React, { useState } from 'react';
import type { ReactNode } from 'react';
import { Input } from '../../../input.tsx';
import type { InputSize } from '../../../input.tsx';
import { LinkIcon, MailIcon, SearchIcon, UserIcon } from '../../../icons/icons.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, choice, text } from '../sample.tsx';

const SIZES: readonly InputSize[] = ['small', 'middle', 'large'];
const KINDS = ['Input', 'Input.TextArea', 'Input.Password'] as const;
const STATUSES = ['none', 'error', 'warning'] as const;

type ControlledInputProps = {
  kind: (typeof KINDS)[number];
  placeholder: string;
  size: InputSize;
  status: (typeof STATUSES)[number];
  disabled: boolean;
  allowClear: boolean;
  prefix: boolean;
};

function ControlledInput({ kind, placeholder, size, status, disabled, allowClear, prefix }: ControlledInputProps) {
  const [value, setValue] = useState('');
  const statusProp = status === 'none' ? undefined : status;
  let field: ReactNode;
  if (kind === 'Input.TextArea') {
    field = (
      <Input.TextArea
        placeholder={placeholder}
        status={statusProp}
        disabled={disabled}
        autoSize={{ minRows: 2, maxRows: 6 }}
        value={value}
        onChange={event => setValue(event.target.value)}
      />
    );
  } else {
    const Field = kind === 'Input.Password' ? Input.Password : Input;
    field = (
      <Field
        placeholder={placeholder}
        size={size}
        status={statusProp}
        disabled={disabled}
        allowClear={allowClear}
        prefix={prefix ? <UserIcon /> : undefined}
        value={value}
        onChange={event => setValue(event.target.value)}
      />
    );
  }
  return (
    <div className="flex w-full max-w-80 flex-col gap-2">
      {field}
      <span className="text-xs text-foreground-secondary">Value: {JSON.stringify(value)}</span>
    </div>
  );
}

export default function InputSample() {
  return (
    <Sample
      title="Input"
      source="src/components/input.tsx"
      description="antd's Input, Input.TextArea and Input.Password"
    >
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Default">
            <Input placeholder="Lesson title" />
            <Input defaultValue="Scales and arpeggios" />
          </SampleState>
          <SampleState label="Disabled">
            <Input placeholder="Lesson title" disabled />
            <Input defaultValue="Scales and arpeggios" disabled />
          </SampleState>
          <SampleState label="Status">
            <Input placeholder="Error" status="error" />
            <Input placeholder="Warning" status="warning" />
          </SampleState>
          <SampleState label="Sizes">
            {SIZES.map(size => (
              <Input key={size} size={size} placeholder={size} />
            ))}
          </SampleState>
          <SampleState label="Prefix and suffix">
            <Input prefix={<SearchIcon />} placeholder="Search lessons" />
            <Input prefix={<MailIcon />} suffix="@example.com" placeholder="Name" />
          </SampleState>
          <SampleState label="Addons">
            <Input addonBefore="https://" addonAfter=".org" defaultValue="music" />
            <Input addonBefore={<LinkIcon />} placeholder="Link" />
          </SampleState>
          <SampleState label="Clearable, with a count">
            <Input allowClear defaultValue="Clear me" />
            <Input showCount maxLength={20} defaultValue="Twenty at most" />
          </SampleState>
          <SampleState label="TextArea">
            <Input.TextArea rows={3} placeholder="Notes on the lesson" />
          </SampleState>
          <SampleState label="TextArea, auto size">
            <Input.TextArea autoSize={{ minRows: 1, maxRows: 4 }} placeholder="Grows with its content" />
          </SampleState>
          <SampleState label="TextArea, count and status">
            <Input.TextArea className="mb-6" showCount maxLength={100} defaultValue="A short text" />
            <Input.TextArea status="error" placeholder="Error" />
          </SampleState>
          <SampleState label="TextArea, disabled">
            <Input.TextArea disabled defaultValue="Read only notes" />
          </SampleState>
          <SampleState label="Password">
            <Input.Password placeholder="Password" />
            <Input.Password defaultValue="secret" disabled />
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            kind: choice(KINDS),
            placeholder: text('Lesson title'),
            size: choice(SIZES, 'middle'),
            status: choice(STATUSES),
            disabled: boolean(),
            allowClear: boolean(),
            prefix: boolean()
          }}
        >
          {values => <ControlledInput {...values} />}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
