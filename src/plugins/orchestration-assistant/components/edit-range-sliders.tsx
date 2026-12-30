import { Slider } from '../../../components/slider.tsx';
import { useTranslation } from 'react-i18next';
import React, { useState, useEffect } from 'react';
import Info from '../../../components/info.tsx';
import OrchestrationUtilities from '../orchestration-utilities.tsx';
import type { Instrument } from '../orchestration-assistant-types.ts';
import type { SliderValue } from '../../../components/slider.tsx';

type EditRangeSlidersProps = {
  instrument: Instrument | undefined;
  onInstrumentChange: (instrument: Instrument) => void;
};

function EditRangeSliders({ instrument, onInstrumentChange }: EditRangeSlidersProps) {
  const { t } = useTranslation('musikisum/educandu-plugin-orchestration-assistant');

  const [sliderValue, setSliderValue] = useState([1, 50]);

  useEffect(() => {
    if (instrument) {
      setSliderValue([instrument.begin, instrument.end]);
    }
  }, [instrument]);

  if (!instrument) {
    return null;
  }

  const handleChange = (value: SliderValue) => {
    setSliderValue(value as number[]);
  };

  const handleSave = (value: SliderValue) => {
    if (!Array.isArray(value) || value.length !== 2) {
      return;
    }
    const [begin, end] = value;
    if (begin !== instrument.begin || end !== instrument.end) {
      onInstrumentChange({ ...instrument, begin, end });
    }
  };

  return (
    <div className="ml-[20.5px] flex max-w-full flex-row items-center gap-1.5">
      <Info tooltip={t('rangeTt')}>{t('range')}</Info>
      <Slider
        range
        min={1}
        max={50}
        value={sliderValue}
        onChange={handleChange}
        onChangeComplete={handleSave}
        tooltip={{ formatter: value => OrchestrationUtilities.tipFormatterList[value - 1] }}
        className="w-full"
        aria-label={t('range')}
      />
    </div>
  );
}

export default EditRangeSliders;
