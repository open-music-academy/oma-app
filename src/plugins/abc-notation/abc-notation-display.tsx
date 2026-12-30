import React, { useState } from 'react';
import AbcPlayer from '../../components/abc-player.tsx';
import AbcNotation from '../../components/abc-notation.tsx';
import CopyrightNotice from '../../components/copyright-notice.tsx';
import { contentWidthClassName } from '../../components/utility-classes.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { AbcNotationContent } from './abc-notation-info.tsx';
import type { TuneObjectArray } from 'abcjs';

function AbcNotationDisplay({ content }: SectionDisplayProps<AbcNotationContent>) {
  const [lastRenderResult, setLastRenderResult] = useState<TuneObjectArray | null>(null);

  return (
    <div>
      <div className={`mx-auto my-0 max-w-full ${contentWidthClassName(content.width)}`}>
        <AbcNotation abcCode={content.abcCode} onRender={setLastRenderResult} />
        {!!content.playMidi && (
          <div className="mt-[15px]">
            <AbcPlayer renderResult={lastRenderResult} />
          </div>
        )}
        <CopyrightNotice value={content.copyrightNotice} />
      </div>
    </div>
  );
}

export default AbcNotationDisplay;
