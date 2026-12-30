import ArrowPanel from './arrow-panel.tsx';
import React, { useRef, useId } from 'react';
import { useTranslation } from 'react-i18next';
import { moveItem } from '../../../utils/array-utils.ts';
import DragAndDropContainer from '../../../components/drag-and-drop-container.tsx';
import type { DragAndDropItem } from '../../../components/drag-and-drop-container.tsx';
import type { ProgressionModelsContent } from '../progression-models-info.tsx';
import type { ModelTemplate } from '../progression-models-types.ts';

type VoiceSwitchProps = {
  modelIndex: number;
  modelTemplates: ModelTemplate[];
  updateContent: (newContentValues: Partial<ProgressionModelsContent>) => void;
};

// The names of the three voices, to be dragged into another order
function VoiceSwitch({ modelIndex, modelTemplates, updateContent }: VoiceSwitchProps) {
  const { t } = useTranslation('musikisum/educandu-plugin-progression-models');
  const droppableIdRef = useRef(useId());
  const modelTemplate = modelTemplates[modelIndex];

  const dragAndDropItems: DragAndDropItem[] = modelTemplate.voiceArrangement.map(voice => ({
    key: `voice${voice}`,
    render: ({ dragHandleProps }) => <ArrowPanel label={t(`v${voice}`)} dragHandleProps={dragHandleProps} />
  }));

  const handleItemMove = (fromIndex: number, toIndex: number) => {
    modelTemplate.voiceArrangement = moveItem(modelTemplate.voiceArrangement, fromIndex, toIndex);
    updateContent({ modelTemplates });
  };

  return (
    <DragAndDropContainer droppableId={droppableIdRef.current} items={dragAndDropItems} onItemMove={handleItemMove} />
  );
}

export default VoiceSwitch;
