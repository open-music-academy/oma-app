import React, { useMemo } from 'react';
import GapGeniusUtils from '../gap-genius-utils.ts';
import Markdown from '../../../components/markdown.tsx';
import { contentWidthClassName } from '../../../components/utility-classes.ts';
import type { GapGeniusContent } from '../gap-genius-info.tsx';

function FootnoteText({ content }: { content: GapGeniusContent }) {
  const { width, text, footnotes } = content;
  const mark = [',', ';', '.', '!', '?'];

  const replacements = useMemo(() => GapGeniusUtils.createNewReplacementObjects(text, footnotes), [text, footnotes]);

  const createFootnotesText = () => {
    let testText = text;
    for (let index = 0; index < replacements.length; index += 1) {
      const match = replacements[index];
      const matchIndex = testText.indexOf(match.rawMatch);
      if (matchIndex !== -1) {
        const nextCharIndex = matchIndex + match.rawMatch.length;
        const nextChar = testText[nextCharIndex];
        let insertText: string;
        const includesMark = mark.includes(nextChar);
        if (includesMark) {
          insertText = `${match.expression}${nextChar}(${index + 1})`;
        } else {
          insertText = `${match.expression}(${index + 1})`;
        }
        const head = testText.substring(0, matchIndex);
        const tail = testText.substring(nextCharIndex + (includesMark ? 1 : 0));
        testText = head.concat('', insertText, tail);
      }
    }
    return testText;
  };

  const area = (
    <React.Fragment>
      <Markdown renderAnchors className={`mx-auto my-0 ${contentWidthClassName(content.width)}`}>
        {createFootnotesText()}
      </Markdown>
      <div style={{ width: `${width}%` }} className="mx-auto my-5">
        <hr className="ml-0 w-[33%]" />
      </div>
      <div className="mt-0 ml-2.5 text-[0.8em] leading-[initial]">
        {replacements.map(obj => (
          <Markdown key={obj.index} renderAnchors className={`mx-auto my-0 ${contentWidthClassName(content.width)}`}>
            {`(${obj.index + 1}) ${obj.list.length === 0 ? '' : obj.list[0]}`}
          </Markdown>
        ))}
      </div>
    </React.Fragment>
  );

  return area;
}

export default FootnoteText;
