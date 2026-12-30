import React from 'react';
import type { ReactNode } from 'react';
import { Splitter } from '../../../components/splitter.tsx';

export default function EditSplitter({ panelA, panelB }: { panelA: ReactNode; panelB: ReactNode }) {
  return (
    <div className="h-full w-full">
      <Splitter layout="horizontal" style={{ width: '100%', height: '100%' }}>
        <Splitter.Panel defaultSize="25%" min="20%" resizable>
          {panelA}
        </Splitter.Panel>
        <Splitter.Panel defaultSize="75%" min="50%" resizable>
          {panelB}
        </Splitter.Panel>
      </Splitter>
    </div>
  );
}
