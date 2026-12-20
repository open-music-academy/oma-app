import React from 'react';
import PropTypes from 'prop-types';
import { Splitter } from '../../../components/splitter.tsx';

export default function EditSplitter({ panelA = null, panelB = null }) {
  return (
    <div style={{ width: '100%', height: '100%' }}>
      <Splitter layout="horizontal" style={{ width: '100%', height: '100%' }}>
        <Splitter.Panel defaultSize="25%" min="20%" resizable>
          {panelA ?? <div />}
        </Splitter.Panel>
        <Splitter.Panel defaultSize="75%" min="50%" resizable>
          {panelB ?? <div />}
        </Splitter.Panel>
      </Splitter>
    </div>
  );
}

EditSplitter.propTypes = {
  panelA: PropTypes.node,
  panelB: PropTypes.node
};
