import { cn } from 'cn';
import React, { useState } from 'react';
import type { ValueRef } from '../piano-types.ts';

type SwitchProps = {
  handleSwitchClick: (isChecked: boolean) => void;
  isNoteInputEnabled?: ValueRef<boolean>;
  // Receives a function that switches it off without an event (another piano on the page took over the MIDI input)
  switchOffRef?: ValueRef<() => void>;
};

export default function Switch({ handleSwitchClick, isNoteInputEnabled, switchOffRef }: SwitchProps) {
  const [isChecked, setIsChecked] = useState(isNoteInputEnabled?.current ?? false);

  if (switchOffRef) {
    switchOffRef.current = () => setIsChecked(false);
  }

  const onClick = () => {
    setIsChecked(!isChecked);
    handleSwitchClick(!isChecked);
  };

  return (
    <div
      className={cn(
        'relative h-[22px] w-11 cursor-pointer rounded-[100px] [transition:all_0.2s_ease-in-out]',
        isChecked ? 'bg-[#6d8bb1]' : 'bg-[#e6e6e6]'
      )}
      onClick={onClick}
    >
      <div
        className={cn(
          'absolute top-0.5 size-[18px] rounded-[50%] bg-white [box-shadow:0px_1px_3px_rgba(0,0,0,0.25)] [transition:all_0.2s_ease-in-out]',
          isChecked ? 'left-[calc(100%-20px)]' : 'left-0.5'
        )}
      />
    </div>
  );
}
