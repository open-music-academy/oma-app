import { Input } from '../../../components/input.tsx';
import { useTranslation } from 'react-i18next';
import React, { useRef, useState } from 'react';
import { filterAbcString, getNumberOfAbcNotes } from './utils.ts';
import AbcNotation from '../../../components/abc-notation.tsx';
import { FormItem } from '../../../components/form.tsx';
import type { ChangeEvent } from 'react';
import type { NoteSequence, ValueRef } from '../piano-types.ts';

type CustomAbcNotationProps = { clef: string; initialAbc: string; abcRef: ValueRef<((abc: string) => void) | null> };

function CustomAbcNotation({ clef, initialAbc, abcRef }: CustomAbcNotationProps) {
  const { t } = useTranslation('benewagner/educandu-plugin-piano');
  const [abc, setAbc] = useState(initialAbc);
  abcRef.current = setAbc;

  return (
    <FormItem label={t('preview')} columns="editor">
      <AbcNotation abcCode={`L:1/4 \n K:C ${clef} \n ${abc}`} />
    </FormItem>
  );
}

type AbcEditorItemProps = {
  index: number;
  testIndex: number;
  noteSequence: NoteSequence;
  handleAbcCodeChanged: (abc: string, testIndex: number, noteSequenceIndex: number) => void;
};

// Abc preview is child so that preview can rerender without Input losing focus
export default function AbcEditorItem({ index, testIndex, noteSequence, handleAbcCodeChanged }: AbcEditorItemProps) {
  const { abc, clef } = noteSequence;

  const [initialAbc, setInitialAbc] = useState(abc);

  const abcRef = useRef<((abc: string) => void) | null>(null);
  const prevInputValueRef = useRef(abc);

  const { t } = useTranslation('benewagner/educandu-plugin-piano');

  const handleCurrentAbcCodeChanged = (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    const newAbc = filterAbcString(value);
    const prevInputValue = prevInputValueRef.current;
    const numberOfInputNotes = getNumberOfAbcNotes(newAbc);
    if (numberOfInputNotes <= 10) {
      // Update state in child to update preview
      abcRef.current?.(newAbc);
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
          defaultValue={initialAbc}
          onChange={handleCurrentAbcCodeChanged}
          onBlur={() => handleAbcCodeChanged(prevInputValueRef.current, testIndex, index)}
        />
      </FormItem>
    </React.Fragment>
  );
}
