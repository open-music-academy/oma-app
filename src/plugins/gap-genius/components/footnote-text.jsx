import PropTypes from 'prop-types';
import React, { useMemo } from 'react';
import GapGeniusUtils from '../gap-genius-utils.js';
import Markdown from '../../../components/markdown.tsx';
import { contentWidthClassName } from '../../../components/utility-classes.ts';

function FootnoteText({ content = null }) {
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
        let insertText;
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
      <div style={{ width: `${width}%` }} className="footnote-line">
        <hr className="line" />
      </div>
      <div className="footnote-content">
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

FootnoteText.propTypes = {
  content: PropTypes.object
};

export default FootnoteText;
