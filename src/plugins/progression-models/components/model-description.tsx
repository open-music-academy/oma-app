import React from 'react';
import { Collapse } from '../../../components/collapse.tsx';
import { useTranslation } from 'react-i18next';
import MarkdownInput from '../../../components/markdown-input.tsx';
import type { ChangeEvent } from 'react';
import type { ProgressionModelsContent } from '../progression-models-info.tsx';
import type { ModelTemplate } from '../progression-models-types.ts';

type ModelDescriptionProps = {
  modelIndex: number;
  modelTemplates: ModelTemplate[];
  updateContent: (newContentValues: Partial<ProgressionModelsContent>) => void;
};

function ModelDescription({ modelIndex, modelTemplates, updateContent }: ModelDescriptionProps) {
  const { t } = useTranslation('musikisum/educandu-plugin-progression-models');
  const capitalizeFirstLetter = (modelName: string) => `${modelName[0].toUpperCase()}${modelName.slice(1)}`;

  const modelTemplate = modelTemplates[modelIndex];

  const handleTextChanged = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    modelTemplate.customDescription = event.target.value;
    updateContent({ modelTemplates });
  };

  const descriptionCollaps = (
    <Collapse
      collapsible="icon"
      defaultActiveKey="panel"
      className="mx-5"
      items={[
        {
          key: 'panel',
          label: <div className="line-clamp-1">{t('showDescription')}</div>,
          children: (
            <MarkdownInput
              value={
                !modelTemplate.customDescription
                  ? t(`defaultDescription${capitalizeFirstLetter(modelTemplate.name)}`)
                  : modelTemplate.customDescription
              }
              onChange={handleTextChanged}
            />
          )
        }
      ]}
    />
  );

  return <div>{modelTemplate.showDescription ? descriptionCollaps : null}</div>;
}

export default ModelDescription;
