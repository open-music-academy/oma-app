import React from 'react';
import { cn } from 'cn';
import { Paragraph } from '../../components/typography.tsx';
import { Divider } from '../../components/divider.tsx';
import { useTranslation } from 'react-i18next';
import ModelProvider from './model-provider.ts';
import Transposer from './components/transposer.ts';
import AbcSnippet from './components/abc-snippet.tsx';
import ModelComposition from './model-composition.ts';
import updateValidation from './update-validation.ts';
import Markdown from '../../components/markdown.tsx';
import Collapsible from '../../components/collapsible.tsx';
import { contentWidthClassName } from '../../components/utility-classes.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { ProgressionModelsContent } from './progression-models-info.tsx';
import type { ToneObject } from './progression-models-types.ts';

export default function ProgressionModelsDisplay({ content }: SectionDisplayProps<ProgressionModelsContent>) {
  const validatedContent = updateValidation.validateContentAfterUpdates(content);

  const { t } = useTranslation('musikisum/educandu-plugin-progression-models');
  const {
    modelTemplates,
    measuresPerLine,
    measure,
    tempo,
    stretchLastLine,
    transposeValue,
    showDescription,
    hideUpperSystem,
    hideLowerSystem,
    example,
    invertRhythm,
    withTies,
    showExample
  } = validatedContent;

  const capitalizeFirstLetter = (modelName: string) => `${modelName[0].toUpperCase()}${modelName.slice(1)}`;
  const cancelUpbeat = modelTemplates[0]?.name === 'ariaDiFiorenza';

  const voices: ToneObject[][][] = [];
  const descriptions: string[] = [];

  for (let index = 0; index < modelTemplates.length; index += 1) {
    const modelTemplate = modelTemplates[index];
    const modelObj = ModelProvider.getModel(modelTemplate.name).getVoices(modelTemplate);
    voices.push(modelObj);
    const text =
      modelTemplate.customDescription === ''
        ? t(`defaultDescription${capitalizeFirstLetter(modelTemplate.name)}`)
        : modelTemplate.customDescription;
    descriptions.push(
      !descriptions.includes(text)
        ? text
        : `${t('descriptionRepeatHead')} ***${t(modelTemplate.name)}*** ${t('descriptionRepeatTail')}`
    );
  }

  const getPlayableABC = () => {
    let playableABC: string | null = null;
    if (voices.length) {
      playableABC = ModelComposition.getCompositionAbcOutput(
        'C',
        measure,
        tempo,
        voices,
        measuresPerLine,
        stretchLastLine,
        invertRhythm,
        hideUpperSystem,
        hideLowerSystem,
        withTies
      );
      if (transposeValue !== 0) {
        playableABC = Transposer.getTransposition(playableABC, transposeValue);
      }
    }
    if (cancelUpbeat && playableABC) {
      playableABC = playableABC.replace(/(V:\d(?:\s+\w+)?\s+)[^|]+\|\s/gm, '$1');
    }
    return playableABC;
  };

  const getDescription = () => {
    if (descriptions.length) {
      return descriptions.reduce(
        (akku, modelDescription) => (!akku ? modelDescription : `${akku}\n\n---\n\n${modelDescription}`),
        ''
      );
    }
    return null;
  };

  const getParagraph = (value: string | null | undefined) => {
    return (
      <Paragraph
        iconClassName="text-(--oma-primary-dark)"
        copyable={{ text: value ?? '', tooltips: [t('abcCopyTtBefore'), t('abcCopyTtAfter')] }}
      >
        {t('abcCopy')}
      </Paragraph>
    );
  };

  const abcResult = getPlayableABC();
  const description = getDescription();
  const markdownElem = (
    <Markdown renderAnchors className="mx-auto my-0 w-full">
      {description}
    </Markdown>
  );
  const showModelAbc = abcResult !== null || !showExample;

  return (
    <div>
      <div className={`mx-auto my-0 ${contentWidthClassName(content.width)}`}>
        {showModelAbc ? <AbcSnippet playableABC={abcResult} /> : null}
        {showModelAbc ? <div className="text-center">{getParagraph(abcResult)}</div> : null}
        {showExample ? (
          <Divider orientation="right" plain>{`${t('showExampleDescription')}: ${t(example.name as string)}`}</Divider>
        ) : null}
        <div className={cn('m-auto', example.abc === '' ? 'w-1/2' : 'w-full')}>
          {showExample ? <AbcSnippet playableABC={example.abc} /> : null}
        </div>
        <div className="text-center">{showExample ? getParagraph(example.abc) : null}</div>
        <div className="h-[calc(var(--oma-content-padding)*2)]" />
        {description && showDescription ? (
          <Collapsible title={t('descriptionTitle')}>{markdownElem}</Collapsible>
        ) : null}
      </div>
    </div>
  );
}
