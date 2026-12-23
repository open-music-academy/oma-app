import React, { useRef, useState } from 'react';
import { Input } from '../../../input.tsx';
import { Radio } from '../../../radio.tsx';
import { Button } from '../../../ui/button.tsx';
import { InputNumber } from '../../../input-number.tsx';
import JsDebouncedInput from '../../../debounced-input.jsx';
import { Sample } from '../sample.tsx';
import { Output, Toolbar, untyped, useEventLog } from './widget-helpers.tsx';

const DebouncedInput = untyped(JsDebouncedInput);

const ELEMENT_TYPES = { Input, TextArea: Input.TextArea };

type ElementTypeName = keyof typeof ELEMENT_TYPES;

export default function DebouncedInputWidget() {
  const apiRef = useRef<{ flush: () => void } | null>(null);
  const { log, logEvent } = useEventLog();
  const [timeLimit, setTimeLimit] = useState(2000);
  const [value, setValue] = useState('Lorem ipsum');
  const [elementType, setElementType] = useState<ElementTypeName>('Input');

  return (
    <Sample title="DebouncedInput" source="src/components/debounced-input.jsx">
      <Toolbar>
        Element type:
        <Radio.Group value={elementType} onChange={event => setElementType(event.target.value as ElementTypeName)}>
          {Object.keys(ELEMENT_TYPES).map(key => (
            <Radio.Button key={key} value={key}>
              {key}
            </Radio.Button>
          ))}
        </Radio.Group>
        Time limit:
        <InputNumber
          aria-label="Time limit"
          min={0}
          step={500}
          value={timeLimit}
          onChange={newValue => setTimeLimit(newValue ?? 0)}
        />
        <Button variant="outline" onClick={() => apiRef.current?.flush()}>
          Flush
        </Button>
      </Toolbar>
      <div>Event log</div>
      <Output height="h-36">{log}</Output>
      <DebouncedInput
        key={elementType}
        apiRef={apiRef}
        timeLimit={timeLimit}
        elementType={ELEMENT_TYPES[elementType]}
        value={value}
        onBlur={() => logEvent('onBlur')}
        onPressEnter={() => logEvent('onPressEnter')}
        onChange={(event: { target: { value: string } }) => {
          setValue(event.target.value);
          logEvent('onChange', event.target.value);
        }}
      />
    </Sample>
  );
}
