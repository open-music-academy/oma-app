import { Slider } from '../../../components/slider.tsx';
import React, { useState, useCallback } from 'react';
import OrchestrationUtilities from '../orchestration-utilities.tsx';
import type { OrchestrationAssistantContent } from '../orchestration-assistant-info.tsx';
import type { SliderValue } from '../../../components/slider.tsx';

type ToneSliderProps = {
  content: OrchestrationAssistantContent;
  updateContent: (newContentValues: Partial<OrchestrationAssistantContent>) => void;
};

export default function ToneSlider({ content, updateContent }: ToneSliderProps) {
  const { from = 1, to = 50 } = content;
  const [live, setLive] = useState([from, to]);

  const handleOnChange = useCallback((values: SliderValue) => {
    return setLive(values as number[]);
  }, []);

  const handleOnChangeComplete = useCallback(
    (values: SliderValue) => {
      const [newFrom, newTo] = values as number[];
      updateContent({ from: newFrom, to: newTo });
    },
    [updateContent]
  );

  return (
    <Slider
      min={1}
      max={50}
      range
      pushable={8}
      value={live}
      allowCross={false}
      onChange={handleOnChange}
      onChangeComplete={handleOnChangeComplete}
      tooltip={{ formatter: value => OrchestrationUtilities.tipFormatterList[value - 1] }}
    />
  );
}
