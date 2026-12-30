import React from 'react';
import AbcSnippet from './abc-snippet.tsx';
import ModelTemplates from '../model-templates.ts';
import InputAndPreview from '../../../components/input-and-preview.tsx';
import NeverScrollingTextArea from '../../../components/never-scrolling-text-area.tsx';
import type { ChangeEvent } from 'react';
import type { ProgressionModelsContent } from '../progression-models-info.tsx';
import type { ModelExampleContent } from '../progression-models-types.ts';

type ModelExampleProps = {
  selectedModel?: string | null;
  example: ModelExampleContent;
  updateContent: (newContentValues: Partial<ProgressionModelsContent>) => void;
};

function ModelExample({ selectedModel = '', example, updateContent }: ModelExampleProps) {
  const handleCurrentAbcCodeChanged = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const abc = event.target.value
      ? event.target.value
      : ModelTemplates.getModelTemplate(selectedModel as string).example.abc;
    const newExample = {
      name: selectedModel,
      abc
    };
    updateContent({ example: newExample });
  };

  return (
    <div>
      {selectedModel && selectedModel !== 'default' ? (
        <div className="mb-[15px]">
          <InputAndPreview
            input={
              <NeverScrollingTextArea minRows={6} value={example.abc ?? ''} onChange={handleCurrentAbcCodeChanged} />
            }
            preview={<AbcSnippet playableABC={example.abc} />}
          />
        </div>
      ) : null}
    </div>
  );
}

export default ModelExample;
