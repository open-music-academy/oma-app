import { Radio } from '../../components/radio.tsx';
import { Tooltip } from '../../components/tooltip.tsx';
import { TESTS_ORDER } from './constants.js';
import { useTranslation } from 'react-i18next';
import { IconArrowsLeftRight } from '../../components/icons/icons.tsx';
import React, { useEffect, useState } from 'react';
import Markdown from '../../components/markdown.jsx';
import QuickTesterIcon from './quick-tester-icon.jsx';
import Collapsible from '../../components/collapsible.jsx';
import CardSelector from '../../components/card-selector.jsx';
import IterationPanel from '../../components/iteration-panel.jsx';
import { sectionDisplayProps } from '../../ui/default-prop-types.js';
import { ensureIsIncluded, shuffleItems } from '../../utils/array-utils.js';
import { contentWidthClassName } from '../../components/utility-classes.ts';

const RadioButton = Radio.Button;
const RadioGroup = Radio.Group;

function QuickTesterDisplay({ content }) {
  const { t } = useTranslation('quickTester');

  const [tests, setTests] = useState([]);
  const [currentTestIndex, setCurrentTestIndex] = useState(0);
  const [viewedTestIndices, setViewedTestIndices] = useState([0]);
  const [isCurrentTestAnswerVisible, setIsCurrentTestAnswerVisible] = useState(false);

  useEffect(() => {
    setTests(content.testsOrder === TESTS_ORDER.random ? shuffleItems(content.tests) : content.tests);
  }, [content.testsOrder, content.tests]);

  useEffect(() => {
    setViewedTestIndices(previousIndices => ensureIsIncluded(previousIndices, currentTestIndex));
  }, [currentTestIndex]);

  const handleAnswerVisibilityChange = event => {
    const { value } = event.target;
    setIsCurrentTestAnswerVisible(value);
  };

  const handleTestCardSelected = testIndex => {
    if (currentTestIndex !== testIndex) {
      setCurrentTestIndex(testIndex);
      setIsCurrentTestAnswerVisible(false);
    }
  };

  const handlePreviousTestClick = () => {
    setCurrentTestIndex(i => i - 1);
    setIsCurrentTestAnswerVisible(false);
  };

  const handleNextTestClick = () => {
    setCurrentTestIndex(i => i + 1);
    setIsCurrentTestAnswerVisible(false);
  };

  const handleResetTestsClick = () => {
    setCurrentTestIndex(0);
    setViewedTestIndices([0]);
    setIsCurrentTestAnswerVisible(false);
    setTests(content.testsOrder === TESTS_ORDER.random ? shuffleItems(content.tests) : content.tests);
  };

  const testCards = tests.map((test, index) => ({
    label: (index + 1).toString(),
    tooltip: t('testNumber', { number: index + 1 })
  }));

  return (
    <div className="QuickTesterDisplay mx-auto my-0">
      <div
        className={`QuickTesterDisplay-content mx-auto my-0 flex flex-col items-center ${contentWidthClassName(content.width)}`}
      >
        <Collapsible
          title={<Markdown inline>{content.teaser}</Markdown>}
          isCollapsible
          isCollapsed
          icon={<QuickTesterIcon />}
        >
          <div className="QuickTesterDisplay-content mx-auto my-0 flex flex-col items-center">
            <Markdown tag="div" inline>
              {content.title}
            </Markdown>
            {testCards.length > 1 && (
              <div className="QuickTesterDisplay-controlPanel mt-[15px] flex w-full items-start justify-between p-[5px]">
                <div className="QuickTesterDisplay-cards mr-control-wide mb-[5px]">
                  <CardSelector
                    cards={testCards}
                    selectedCardIndex={currentTestIndex}
                    visitedCardIndices={viewedTestIndices}
                    onCardSelected={handleTestCardSelected}
                    treatSelectedCardAsVisited
                  />
                  {content.testsOrder === TESTS_ORDER.random && (
                    <Tooltip title={t('common:randomizedTests')}>
                      <IconArrowsLeftRight
                        aria-label="Randomized order"
                        className="QuickTesterDisplay-randomTestsIcon ml-[5px] text-(length:--oma-font-size-xs)"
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
            <div className="QuickTesterDisplay-test mt-[15px] flex min-h-[200px] w-full items-center justify-center rounded-md border border-border-light text-center">
              {!isCurrentTestAnswerVisible && <Markdown>{tests?.[currentTestIndex]?.question}</Markdown>}
              {!!isCurrentTestAnswerVisible && <Markdown>{tests?.[currentTestIndex]?.answer}</Markdown>}
            </div>
            <RadioGroup
              className="QuickTesterDisplay-radioGroup mt-[15px]! flex"
              value={isCurrentTestAnswerVisible}
              onChange={handleAnswerVisibilityChange}
            >
              <RadioButton className="QuickTesterDisplay-radioButton flex select-none justify-center" value={false}>
                {t('common:question')}
              </RadioButton>
              <RadioButton className="QuickTesterDisplay-radioButton flex select-none justify-center" value>
                {t('common:answer')}
              </RadioButton>
            </RadioGroup>
          </div>
        </Collapsible>
      </div>
    </div>
  );
}

QuickTesterDisplay.propTypes = {
  ...sectionDisplayProps
};

export default QuickTesterDisplay;
