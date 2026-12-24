import classNames from 'classnames';
import { Radio } from '../../components/radio.tsx';
import { Tooltip } from '../../components/tooltip.tsx';
import { useTranslation } from 'react-i18next';
import { IconArrowsLeftRight } from '../../components/icons/icons.tsx';
import Markdown from '../../components/markdown.tsx';
import AbcPlayer from '../../components/abc-player.jsx';
import AbcNotation from '../../components/abc-notation.jsx';
import ClientConfig from '../../bootstrap/client-config.js';
import CardSelector from '../../components/card-selector.tsx';
import React, { Fragment, useEffect, useState } from 'react';
import { MEDIA_SCREEN_MODE } from '../../domain/constants.js';
import IterationPanel from '../../components/iteration-panel.jsx';
import { useService } from '../../components/container-context.js';
import CopyrightNotice from '../../components/copyright-notice.jsx';
import { SOUND_MODE, TESTS_ORDER, TEST_MODE } from './constants.js';
import { sectionDisplayProps } from '../../ui/default-prop-types.js';
import MediaPlayer from '../../components/media-player/media-player.jsx';
import { ensureIsIncluded, shuffleItems } from '../../utils/array-utils.js';
import { getAccessibleUrl, isInternalSourceType } from '../../utils/source-utils.js';
import { contentWidthClassName } from '../../components/utility-classes.ts';

const RadioButton = Radio.Button;
const RadioGroup = Radio.Group;

function EarTrainingDisplay({ content }) {
  const [tests, setTests] = useState([]);
  const { t } = useTranslation('earTraining');
  const clientConfig = useService(ClientConfig);
  const [currentTestIndex, setCurrentTestIndex] = useState(0);
  const [viewedTestIndices, setViewedTestIndices] = useState([0]);
  const [renderResultForAnswer, setRenderResultForAnswer] = useState(null);
  const [isCurrentTestAnswerVisible, setIsCurrentTestAnswerVisible] = useState(false);

  const { title, width } = content;
  const currentTest = tests[currentTestIndex] || null;

  useEffect(() => {
    setTests(content.testsOrder === TESTS_ORDER.random ? shuffleItems(content.tests) : content.tests);
  }, [content.testsOrder, content.tests]);

  const handleAnswerVisibilityChange = event => {
    const { value } = event.target;
    setIsCurrentTestAnswerVisible(value);
  };

  const handleTestCardSelected = testIndex => {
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
        <div className="EarTrainingDisplay-soundPlayer mx-auto mt-5">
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
      <div className="EarTrainingDisplay-soundPlayer mx-auto mt-5">
        <AbcPlayer renderResult={renderResultForAnswer} initialVolume={currentTest.abcMidiSound.initialVolume} />
      </div>
    );
  };

  const testCards = tests.map((test, index) => ({
    label: (index + 1).toString(),
    tooltip: t('testNumber', { number: index + 1 })
  }));

  return (
    <div className="EarTrainingDisplay fa5">
      <div
        className={`EarTrainingDisplay-contentWrapper mx-auto flex max-w-full flex-col text-center ${contentWidthClassName(width)}`}
      >
        <h3>
          <Markdown inline>{title}</Markdown>
        </h3>
        {!!tests.length && (
          <div className="EarTrainingDisplay-test my-[15px] rounded-md p-2.5 [border:1px_solid_var(--oma-border)]">
            {currentTest.testMode === TEST_MODE.image && (
              <Fragment>
                <div className="EarTrainingDisplay-images grid grid-cols-[1fr] grid-rows-[1fr] items-center justify-items-center">
                  <img
                    className={classNames(
                      'EarTrainingDisplay-image max-w-full [grid-column:1] [grid-row:1]',
                      isCurrentTestAnswerVisible
                        ? 'EarTrainingDisplay-image--visible visible opacity-100 [transition:opacity_300ms_ease,visibility_300ms_step-start]'
                        : 'invisible opacity-0 [transition:opacity_300ms_ease,visibility_300ms_step-end]'
                    )}
                    src={getAccessibleUrl({
                      url: currentTest.answerImage.sourceUrl,
                      cdnRootUrl: clientConfig.cdnRootUrl
                    })}
                  />
                  <img
                    className={classNames(
                      'EarTrainingDisplay-image max-w-full [grid-column:1] [grid-row:1]',
                      !isCurrentTestAnswerVisible
                        ? 'EarTrainingDisplay-image--visible visible opacity-100 [transition:opacity_300ms_ease,visibility_300ms_step-start]'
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
              <div className="EarTrainingDisplay-testAbcWrapper grid">
                <div
                  className={classNames(
                    'EarTrainingDisplay-testAbc [grid-column:1] [grid-row:1]',
                    !isCurrentTestAnswerVisible ? 'is-visible visible' : 'invisible'
                  )}
                >
                  <AbcNotation abcCode={currentTest.questionAbcCode} />
                </div>
                <div
                  className={classNames(
                    'EarTrainingDisplay-testAbc [grid-column:1] [grid-row:1]',
                    !!isCurrentTestAnswerVisible ? 'is-visible visible' : 'invisible'
                  )}
                >
                  <AbcNotation abcCode={currentTest.answerAbcCode} onRender={setRenderResultForAnswer} />
                </div>
              </div>
            )}
            {renderSoundPlayer()}
            <RadioGroup
              className="EarTrainingDisplay-radioGroup"
              value={isCurrentTestAnswerVisible}
              onChange={handleAnswerVisibilityChange}
            >
              <RadioButton className="EarTrainingDisplay-radioButton flex select-none justify-center" value={false}>
                {t('common:question')}
              </RadioButton>
              <RadioButton className="EarTrainingDisplay-radioButton flex select-none justify-center" value>
                {t('common:answer')}
              </RadioButton>
            </RadioGroup>
          </div>
        )}
        {testCards.length > 1 && (
          <div className="EarTrainingDisplay-controlPanel">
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
                  <IconArrowsLeftRight aria-label="Randomized order" className="EarTrainingDisplay-randomTestsIcon" />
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

EarTrainingDisplay.propTypes = {
  ...sectionDisplayProps
};

export default EarTrainingDisplay;
