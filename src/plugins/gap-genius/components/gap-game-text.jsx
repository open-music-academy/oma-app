import PropTypes from 'prop-types';
import { Tooltip } from '../../../components/tooltip.tsx';
import { Button } from '../../../components/ui/button.tsx';
import GapManager from '../gap-manager.js';
import { useTranslation } from 'react-i18next';
import GapResultPie from './gap-result-pie.jsx';
import GapResultTable from './gap-result-table.jsx';
import React, { useState, useEffect } from 'react';
import GapGeniusUtils from '../gap-genius-utils.js';
import GapGameTextInput from './gap-game-text-input.jsx';
import cloneDeep from '../../../utils/clone-deep.js';
import { contentWidthClassName } from '../../../components/utility-classes.ts';

function GapGameText({ content = null }) {
  const { t } = useTranslation('musikisum/educandu-plugin-gap-genius');

  const { width, text, footnotes, showFillIns } = content;
  const exampleResults = GapGeniusUtils.exampleResults;

  const [tester, setTester] = useState();
  const [evaluate, setEvaluate] = useState(false);
  const [results, setResults] = useState();

  // biome-ignore lint/correctness/useExhaustiveDependencies: carried over from an eslint-disable comment
  useEffect(() => {
    const repl = GapGeniusUtils.createNewReplacementObjects(text, footnotes);
    const obj = repl.reduce((akku, item) => {
      akku[item.index] = {
        expression: item.expression,
        gaptext: item.gaptext,
        gapInput: showFillIns ? exampleResults[item.index] : '',
        synonyms: item.list
      };
      return akku;
    }, {});
    setTester(obj);
  }, []);

  const onChange = (index, value) => {
    const testCopy = cloneDeep(tester);
    testCopy[index].gapInput = value;
    setTester(testCopy);
  };

  const createGapGameText = () => {
    const elements = [];
    let lastIndex = 0;
    let index = 0;
    const matches = GapGeniusUtils.createNewReplacementObjects(text, false);
    for (const match of matches) {
      const { rawMatch } = match;
      const matchIndex = text.indexOf(rawMatch, lastIndex);
      if (matchIndex !== -1) {
        elements.push(text.substring(lastIndex, matchIndex));
        elements.push(
          <GapGameTextInput key={index} index={index} onTextInputChange={onChange} showFillIns={showFillIns} />
        );
        lastIndex = matchIndex + rawMatch.length;
        index += 1;
      }
    }
    elements.push(text.substring(lastIndex));
    return elements;
  };

  const onEvaluateButtonClick = () => {
    setEvaluate(!evaluate);
    if (!evaluate) {
      setResults(GapManager.refreshResults(tester));
    }
  };

  const onRefreshButtonClick = () => {
    const newResults = GapManager.refreshResults(tester);
    setResults(newResults);
  };

  const table = (
    <div className="left">
      <GapResultTable tester={tester} results={results} />
    </div>
  );
  const pie = (
    <div className="right">
      <GapResultPie tester={tester} results={results} />
    </div>
  );

  return (
    <div className={`mx-auto my-0 ${contentWidthClassName(width)}`}>
      <div className="gaptext-content">{createGapGameText()}</div>
      <div className="gaptext-button-area">
        <Tooltip title={t('resultButton')}>
          <Button onClick={onEvaluateButtonClick}>{!evaluate ? t('checkResult') : t('hideResult')}</Button>
        </Tooltip>
        <Tooltip title={t('refreshButton')}>
          <Button onClick={onRefreshButtonClick} disabled={!evaluate}>
            {t('refreshResult')}
          </Button>
        </Tooltip>
      </div>
      {evaluate ? (
        <div className="gaptext-evaluation-area">
          {table}
          {pie}
        </div>
      ) : null}
    </div>
  );
}

GapGameText.propTypes = {
  content: PropTypes.object
};

export default GapGameText;
