import abcjs from 'abcjs';
import React, { useEffect, useRef } from 'react';
import { useStableCallback } from '../ui/hooks.js';
import { noop } from '../utils/noop.ts';
import type { AbcVisualParams, TuneObjectArray } from 'abcjs';

const abcOptions: AbcVisualParams = {
  paddingtop: 0,
  // Sometimes ABC renders outside on the bottom, so we add some extra space
  paddingbottom: 10,
  paddingright: 0,
  paddingleft: 0,
  responsive: 'resize'
};

type AbcNotationProps = {
  abcCode?: string;
  // Called with the rendered score, which AbcPlayer can play
  onRender?: (renderResult: TuneObjectArray) => void;
};

function AbcNotation({ abcCode = '', onRender = noop }: AbcNotationProps) {
  const abcContainerRef = useRef<HTMLDivElement>(null);
  const onRenderStable = useStableCallback(onRender);

  useEffect(() => {
    onRenderStable(abcjs.renderAbc(abcContainerRef.current as HTMLDivElement, abcCode, abcOptions));
  }, [abcCode, abcContainerRef, onRenderStable]);

  return (
    <div>
      <div className="text-black" ref={abcContainerRef} />
    </div>
  );
}

export default AbcNotation;
