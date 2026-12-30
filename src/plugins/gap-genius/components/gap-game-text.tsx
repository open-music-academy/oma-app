import { Tooltip } from '../../../components/tooltip.tsx';
import { Button } from '../../../components/ui/button.tsx';
import GapManager from '../gap-manager.ts';
import { useTranslation } from 'react-i18next';
import GapResultPie from './gap-result-pie.tsx';
import GapResultTable from './gap-result-table.tsx';
import React, { useState, useEffect } from 'react';
import GapGeniusUtils from '../gap-genius-utils.ts';
import GapGameTextInput from './gap-game-text-input.tsx';
import cloneDeep from '../../../utils/clone-deep.ts';
import { contentWidthClassName } from '../../../components/utility-classes.ts';
import type { ReactNode } from 'react';
import type { GapGeniusContent } from '../gap-genius-info.tsx';
import type { GapResult, GapTester } from '../gap-manager.ts';

function GapGameText({ content }: { content: GapGeniusContent }) {
  const { t } = useTranslation('musikisum/educandu-plugin-gap-genius');

  const { width, text, footnotes, showFillIns } = content;
  const exampleResults = GapGeniusUtils.exampleResults;

  const [tester, setTester] = useState<GapTester>({});
  const [evaluate, setEvaluate] = useState(false);
  const [results, setResults] = useState<GapResult[]>([]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: carried over from an eslint-disable comment
  useEffect(() => {
    const repl = GapGeniusUtils.createNewReplacementObjects(text, footnotes);
    const obj = repl.reduce<GapTester>((akku, item) => {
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

  const onChange = (index: number, value: string) => {
    const testCopy = cloneDeep(tester);
    testCopy[index].gapInput = value;
    setTester(testCopy);
  };

  const createGapGameText = () => {
    const elements: ReactNode[] = [];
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
    <div className="grow [border-right:1px_solid_#DB6F6F] pr-5">
      <GapResultTable tester={tester} results={results} />
    </div>
  );
  const pie = (
    <div className="w-[30%] min-w-[150px] shrink-0 pl-5">
      <GapResultPie results={results} />
    </div>
  );

  return (
    <div className={`mx-auto my-0 ${contentWidthClassName(width)}`}>
      <div className="leading-[2.5em]">{createGapGameText()}</div>
      <div className="my-10 flex justify-between gap-1.5 pt-10 [border-top:1px_solid_gray]">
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
        <div className="flex items-center p-5">
          {table}
          {pie}
        </div>
      ) : null}
    </div>
  );
}

export default GapGameText;
