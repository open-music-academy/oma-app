import React from 'react';
import colors from '../colors.ts';
import ColorPicker from '../../../components/color-picker.tsx';
import type { Instrument } from '../orchestration-assistant-types.ts';
import { INSPECTOR_ITEM_CLASS_NAME } from './inspector-class-name.ts';

type EditColorProps = {
  instrument: Instrument | undefined;
  onInstrumentChange: (instrument: Instrument) => void;
};

function EditColor({ instrument, onInstrumentChange }: EditColorProps) {
  if (!instrument) {
    return null;
  }

  const handleColorChange = (changedColor: string) => {
    onInstrumentChange({ ...instrument, color: changedColor });
  };

  return (
    <div className={INSPECTOR_ITEM_CLASS_NAME}>
      <span>Farbe:</span>
      <ColorPicker color={instrument.color ?? colors.default} onChange={handleColorChange} />
    </div>
  );
}

export default EditColor;
