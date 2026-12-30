import classNames from 'classnames';
import { Radio } from '../../components/radio.tsx';
import { Tooltip } from '../../components/tooltip.tsx';
import { useTranslation } from 'react-i18next';
import { IconArrowsLeftRight } from '../../components/icons/icons.tsx';
import Markdown from '../../components/markdown.tsx';
import AbcPlayer from '../../components/abc-player.tsx';
import AbcNotation from '../../components/abc-notation.tsx';
import ClientConfig from '../../bootstrap/client-config.ts';
import CardSelector from '../../components/card-selector.tsx';
import React, { Fragment, useEffect, useState } from 'react';
import { MEDIA_SCREEN_MODE } from '../../domain/constants.ts';
import IterationPanel from '../../components/iteration-panel.tsx';
import { useService } from '../../components/container-context.ts';
import CopyrightNotice from '../../components/copyright-notice.tsx';
import { SOUND_MODE, TESTS_ORDER, TEST_MODE } from './constants.ts';
import MediaPlayer from '../../components/media-player/media-player.tsx';
import { ensureIsIncluded, shuffleItems } from '../../utils/array-utils.ts';
import { getAccessibleUrl, isInternalSourceType } from '../../utils/source-utils.ts';
import { contentWidthClassName, testsControlPanelClassName } from '../../components/utility-classes.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { EarTrainingContent } from './ear-training-info.tsx';
import type { RadioChangeEvent } from '../../components/radio.tsx';
import type { TuneObjectArray } from 'abcjs';

const RadioButton = Radio.Button;
const RadioGroup = Radio.Group;

function EarTrainingDisplay({ content }: SectionDisplayProps<EarTrainingContent>) {
  const [tests, setTests] = useState<EarTrainingContent['tests']>([]);
  const { t } = useTranslation('earTraining');
  const clientConfig = useService(ClientConfig) as { cdnRootUrl: string };
  const [currentTestIndex, setCurrentTestIndex] = useState(0);
  const [viewedTestIndices, setViewedTestIndices] = useState<number[]>([0]);
  const [renderResultForAnswer, setRenderResultForAnswer] = useState<TuneObjectArray | null>(null);
  const [isCurrentTestAnswerVisible, setIsCurrentTestAnswerVisible] = useState(false);

  const { title, width } = content;
  // Undefined only until the effect below has set the tests
  const currentTest = tests[currentTestIndex];

  useEffect(() => {
    setTests(content.testsOrder === TESTS_ORDER.random ? shuffleItems(content.tests) : content.tests);
  }, [content.testsOrder, content.tests]);

  const handleAnswerVisibilityChange = (event: RadioChangeEvent<boolean>) => {
    const { value } = event.target;
    setIsCurrentTestAnswerVisible(value);
  };

  const handleTestCardSelected = (testIndex: number) => {
    if (currentTestIndex !== testIndex) {
      setCurrentTestIndex(testIndex);
      setViewedTestIndices(ensureIsIncluded(viewedTestIndices, testIndex));
      setIsCurrentTestAnswerVisible(false);
      setRenderResultForAnswer(null);
    }
  };

  const handlePreviousTestClick = () => {
    const previousTestIndex = currentTestIndex - 1;
    setCurrentTestIndex(previousTestIndex);
    setViewedTestIndices(ensureIsIncluded(viewedTestIndices, previousTestIndex));
    setIsCurrentTestAnswerVisible(false);
    setRenderResultForAnswer(null);
  };

  const handleNextTestClick = () => {
    const nextTestIndex = currentTestIndex + 1;
    setCurrentTestIndex(nextTestIndex);
    setViewedTestIndices(ensureIsIncluded(viewedTestIndices, nextTestIndex));
    setIsCurrentTestAnswerVisible(false);
    setRenderResultForAnswer(null);
  };

  const handleResetTestsClick = () => {
    setCurrentTestIndex(0);
    setViewedTestIndices([0]);
    setIsCurrentTestAnswerVisible(false);
    setRenderResultForAnswer(null);
    setTests(content.testsOrder === TESTS_ORDER.random ? shuffleItems(content.tests) : content.tests);
  };

  const renderSoundPlayer = () => {
    if (currentTest.soundMode === SOUND_MODE.source) {
      const url = getAccessibleUrl({ url: currentTest.sourceSound.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });
      const allowDownload = isInternalSourceType({
        url: currentTest.sourceSound.sourceUrl,
        cdnRootUrl: clientConfig.cdnRootUrl
      });

      return (
        <div className="mx-auto mt-5">
          {!!url && (
            <MediaPlayer
              allowDownload={allowDownload}
              allowLoop
              allowMediaInfo
              allowPlaybackRate
              initialVolume={currentTest.sourceSound.initialVolume}
              playbackRange={currentTest.sourceSound.playbackRange}
              screenMode={MEDIA_SCREEN_MODE.none}
              sourceUrl={url}
            />
          )}
          <CopyrightNotice value={currentTest.sourceSound.copyrightNotice} />
        </div>
      );
    }

    return (
      <div className="mx-auto mt-5">
        <AbcPlayer renderResult={renderResultForAnswer} initialVolume={currentTest.abcMidiSound.initialVolume} />
      </div>
    );
  };

  const testCards = tests.map((test, index) => ({
    label: (index + 1).toString(),
    tooltip: t('testNumber', { number: index + 1 })
  }));

  return (
    <div>
      <div className={`mx-auto flex max-w-full flex-col text-center ${contentWidthClassName(width)}`}>
        <h3>
          <Markdown inline>{title}</Markdown>
        </h3>
        {!!tests.length && (
          <div className="my-[15px] rounded-md p-2.5 [border:1px_solid_var(--oma-border)]">
            {currentTest.testMode === TEST_MODE.image && (
              <Fragment>
                <div className="grid grid-cols-[1fr] grid-rows-[1fr] items-center justify-items-center">
                  <img
                    className={classNames(
                      'max-w-full [grid-column:1] [grid-row:1]',
                      isCurrentTestAnswerVisible
                        ? 'visible opacity-100 [transition:opacity_300ms_ease,visibility_300ms_step-start]'
                        : 'invisible opacity-0 [transition:opacity_300ms_ease,visibility_300ms_step-end]'
                    )}
                    src={getAccessibleUrl({
                      url: currentTest.answerImage.sourceUrl,
                      cdnRootUrl: clientConfig.cdnRootUrl
                    })}
                  />
                  <img
                    className={classNames(
                      'max-w-full [grid-column:1] [grid-row:1]',
                      !isCurrentTestAnswerVisible
                        ? 'visible opacity-100 [transition:opacity_300ms_ease,visibility_300ms_step-start]'
                        : 'invisible opacity-0 [transition:opacity_300ms_ease,visibility_300ms_step-end]'
                    )}
                    src={getAccessibleUrl({
                      url: currentTest.questionImage.sourceUrl,
                      cdnRootUrl: clientConfig.cdnRootUrl
                    })}
                  />
                </div>
                <CopyrightNotice
                  value={
                    isCurrentTestAnswerVisible
                      ? currentTest.answerImage.copyrightNotice
                      : currentTest.questionImage.copyrightNotice
                  }
                />
              </Fragment>
            )}
            {currentTest.testMode === TEST_MODE.abcCode && (
              <div className="grid">
                <div
                  className={classNames(
                    '[grid-column:1] [grid-row:1]',
                    !isCurrentTestAnswerVisible ? 'visible' : 'invisible'
                  )}
                >
                  <AbcNotation abcCode={currentTest.questionAbcCode} />
                </div>
                <div
                  className={classNames(
                    '[grid-column:1] [grid-row:1]',
                    isCurrentTestAnswerVisible ? 'visible' : 'invisible'
                  )}
                >
                  <AbcNotation abcCode={currentTest.answerAbcCode} onRender={setRenderResultForAnswer} />
                </div>
              </div>
            )}
            {renderSoundPlayer()}
            <RadioGroup
              className="mx-auto mt-[15px] flex max-w-fit"
              value={isCurrentTestAnswerVisible}
              onChange={handleAnswerVisibilityChange}
            >
              <RadioButton className="flex select-none justify-center" value={false}>
                {t('common:question')}
              </RadioButton>
              <RadioButton className="flex select-none justify-center" value>
                {t('common:answer')}
              </RadioButton>
            </RadioGroup>
          </div>
        )}
        {testCards.length > 1 && (
          <div className={testsControlPanelClassName}>
            <div>
              <CardSelector
                cards={testCards}
                onCardSelected={handleTestCardSelected}
                selectedCardIndex={currentTestIndex}
                visitedCardIndices={viewedTestIndices}
                treatSelectedCardAsVisited
              />
              {content.testsOrder === TESTS_ORDER.random && (
                <Tooltip title={t('common:randomizedTests')}>
                  <IconArrowsLeftRight
                    aria-label="Randomized order"
                    className="ml-[5px] text-(length:--oma-font-size-xs)"
                  />
                </Tooltip>
              )}
            </div>
            <IterationPanel
              itemCount={testCards.length}
              selectedItemIndex={currentTestIndex}
              onNextClick={handleNextTestClick}
              onPreviousClick={handlePreviousTestClick}
              onResetClick={handleResetTestsClick}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default EarTrainingDisplay;
