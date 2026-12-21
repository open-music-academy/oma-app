import React, { useState } from 'react';
import AbcPlayer from '../../components/abc-player.jsx';
import AbcNotation from '../../components/abc-notation.jsx';
import CopyrightNotice from '../../components/copyright-notice.jsx';
import { sectionDisplayProps } from '../../ui/default-prop-types.js';
import { contentWidthClassName } from '../../components/utility-classes.ts';

function AbcNotationDisplay({ content }) {
  const [lastRenderResult, setLastRenderResult] = useState(null);

  return (
    <div className="AbcNotation">
      <div className={`AbcNotation-wrapper mx-auto my-0 max-w-full ${contentWidthClassName(content.width)}`}>
        <AbcNotation abcCode={content.abcCode} onRender={setLastRenderResult} />
        {!!content.playMidi && (
          <div className="AbcNotation-player">
            <AbcPlayer renderResult={lastRenderResult} />
          </div>
        )}
        <CopyrightNotice value={content.copyrightNotice} />
      </div>
    </div>
  );
}

AbcNotationDisplay.propTypes = {
  ...sectionDisplayProps
};

export default AbcNotationDisplay;
