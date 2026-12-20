import PropTypes from 'prop-types';
import { Input } from '../../../components/input.tsx';
import { useTranslation } from 'react-i18next';
import React, { useRef, useState } from 'react';
import { filterAbcString, getNumberOfAbcNotes } from './utils.js';
import AbcNotation from '../../../components/abc-notation.jsx';
import { FormItem } from '../../../components/form.tsx';

function CustomAbcNotation({ clef, initialAbc, abcRef }) {
  const { t } = useTranslation('benewagner/educandu-plugin-piano');
  const [abc, setAbc] = useState(initialAbc);
  abcRef.current = setAbc;

  return (
    <FormItem label={t('preview')} columns="editor">
      <AbcNotation abcCode={`L:1/4 \n K:C ${clef} \n ${abc}`} />
    </FormItem>
  );
}

// Abc preview is child so that preview can rerender without Input losing focus
export default function AbcEditorItem(props) {
  const { index, testIndex, noteSequence, handleAbcCodeChanged } = props;

  const { abc } = noteSequence;
  const { clef } = noteSequence;

  const [initialAbc, setInitialAbc] = useState(abc);

  const abcRef = useRef(null);
  const inputRef = useRef(null);
  const prevInputValueRef = useRef(abc);

  const { t } = useTranslation('benewagner/educandu-plugin-piano');

  const handleCurrentAbcCodeChanged = event => {
    const value = event.target.value;
    const newAbc = filterAbcString(value);
    const prevInputValue = prevInputValueRef.current;
    const numberOfInputNotes = getNumberOfAbcNotes(newAbc);
    if (numberOfInputNotes <= 10) {
      // Update state in child to update preview
      abcRef.current(newAbc);
      prevInputValueRef.current = value;
    } else {
      setInitialAbc(prevInputValue);
    }
  };

  return (
    <React.Fragment>
      <CustomAbcNotation initialAbc={abc} clef={clef} abcRef={abcRef} />
      <FormItem label={t('abcCode')} columns="editor">
        <Input
          allowClear
          ref={inputRef}
          defaultValue={initialAbc}
          onChange={handleCurrentAbcCodeChanged}
          onBlur={() => handleAbcCodeChanged(prevInputValueRef.current, testIndex, index)}
        />
      </FormItem>
    </React.Fragment>
  );
}

CustomAbcNotation.propTypes = {
  abcRef: PropTypes.object.isRequired,
  clef: PropTypes.string.isRequired,
  initialAbc: PropTypes.string.isRequired
};

AbcEditorItem.propTypes = {
  noteSequence: PropTypes.object.isRequired,
  handleAbcCodeChanged: PropTypes.func.isRequired,
  index: PropTypes.number.isRequired,
  testIndex: PropTypes.number.isRequired
};
