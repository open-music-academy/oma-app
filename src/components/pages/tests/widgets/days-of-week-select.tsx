import React, { useState } from 'react';
import JsDaysOfWeekSelect from '../../../days-of-week-select.jsx';
import { untyped } from './widget-helpers.tsx';
import { Sample } from '../sample.tsx';

const DaysOfWeekSelect = untyped(JsDaysOfWeekSelect);

export default function DaysOfWeekSelectWidget() {
  const [value, setValue] = useState('');
  return (
    <Sample title="DaysOfWeekSelect" source="src/components/days-of-week-select.jsx">
      <div className="grid grid-cols-[400px_1fr] items-start gap-5 phone:grid-cols-1">
        <DaysOfWeekSelect value={value} onChange={setValue} />
        <span>Current value: {JSON.stringify(value)}</span>
      </div>
    </Sample>
  );
}
