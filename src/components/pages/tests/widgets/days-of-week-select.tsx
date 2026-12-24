import React, { useState } from 'react';
import DaysOfWeekSelect from '../../../days-of-week-select.tsx';
import { Sample } from '../sample.tsx';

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
