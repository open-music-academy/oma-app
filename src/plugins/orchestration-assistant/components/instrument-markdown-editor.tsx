import { useClickOutside } from '../use-click-outside.ts';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import MarkdownInput from '../../../components/markdown-input.tsx';
import type { ChangeEvent } from 'react';
import type { Instrument } from '../orchestration-assistant-types.ts';

type InstrumentMarkdownEditorProps = {
  instrument: Instrument | undefined;
  onInstrumentChange: (instrument: Instrument) => void;
  // The language of the description to edit
  language: 'de' | 'en';
};

function InstrumentMarkdownEditor({ instrument, onInstrumentChange, language }: InstrumentMarkdownEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [description, setDescription] = useState(instrument ? instrument[language] : '');

  useEffect(() => {
    if (!instrument) {
      return;
    }
    setDescription(instrument[language]);
  }, [instrument, language]);

  const saveIfDirty = useCallback(() => {
    if (!instrument) {
      return;
    }
    if (description !== instrument[language]) {
      onInstrumentChange({ ...instrument, [language]: description });
    }
  }, [description, instrument, language, onInstrumentChange]);

  const handleChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setDescription(event.target.value);
  };

  useClickOutside(containerRef, saveIfDirty);

  if (!instrument) {
    return null;
  }
  return (
    <div ref={containerRef}>
      <MarkdownInput value={description ?? ''} onChange={handleChange} renderAnchors />
    </div>
  );
}

export default InstrumentMarkdownEditor;
