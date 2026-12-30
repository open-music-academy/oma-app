import React from 'react';
import { Input } from '../../../components/input.tsx';
import GapGeniusUtils from '../gap-genius-utils.ts';

type GapGameTextInputProps = {
  index: number;
  onTextInputChange: (index: number, value: string) => void;
  showFillIns: boolean;
};

function GapGameTextInput({ index, onTextInputChange, showFillIns }: GapGameTextInputProps) {
  const exampleResults = GapGeniusUtils.exampleResults;

  return (
    <Input
      aria-label={`Gap ${index + 1}`}
      defaultValue={showFillIns ? (exampleResults[index] ?? '') : ''}
      onChange={e => onTextInputChange(index, e.target.value)}
      style={{ display: 'inline-block', width: 200, margin: '0 10px' }}
    />
  );
}

export default GapGameTextInput;
