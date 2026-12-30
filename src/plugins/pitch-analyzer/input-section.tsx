import Piano from './piano.tsx';
import { Collapse } from '../../components/collapse.tsx';
import { Input } from '../../components/input.tsx';
import { useTranslation } from 'react-i18next';
import { IconTrash } from '../../components/icons/icons.tsx';
import React, { useRef, useState, useEffect } from 'react';
import type { ChangeEvent } from 'react';

const { TextArea } = Input;

const NOTE_BASE_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

function pitchClassOf(note: string) {
  const match = note.match(/^([\^_=]*)([A-Ga-g])/);
  if (!match) {
    return null;
  }
  const prefix = match[1];
  const letter = match[2].toUpperCase();
  let pc = NOTE_BASE_PC[letter];
  if (prefix === '^^') {
    pc += 2;
  } else if (prefix === '^') {
    pc += 1;
  } else if (prefix === '__') {
    pc -= 2;
  } else if (prefix === '_') {
    pc -= 1;
  }
  return ((pc % 12) + 12) % 12;
}

function deduplicateNotes(notes: string[]) {
  const lastIndexByPc: Record<number, number> = {};
  notes.forEach((note, i) => {
    const pc = pitchClassOf(note);
    if (pc !== null) {
      lastIndexByPc[pc] = i;
    }
  });
  return notes.filter((note, i) => {
    const pc = pitchClassOf(note);
    if (pc === null) {
      return true;
    }
    return lastIndexByPc[pc] === i;
  });
}

function applyAccidentalContext(notes: string[]) {
  const accidentalActive: Record<string, boolean> = {};
  return notes.map(note => {
    if (!/^[\^_=]?[A-Ga-g]/.test(note)) {
      return note;
    }
    const hasAccidental = note.startsWith('^') || note.startsWith('_');
    const hasNatural = note.startsWith('=');
    const stripped = note.replace(/^[\^_=]+/, '');
    const pitchLetter = stripped[0].toUpperCase();

    if (hasAccidental) {
      accidentalActive[pitchLetter] = true;
      return note;
    }
    if (hasNatural) {
      const wasActive = !!accidentalActive[pitchLetter];
      accidentalActive[pitchLetter] = false;
      return wasActive ? note : stripped;
    }
    if (accidentalActive[pitchLetter]) {
      accidentalActive[pitchLetter] = false;
      return `=${note}`;
    }
    return note;
  });
}

function processNotes(notes: string[]) {
  return applyAccidentalContext(deduplicateNotes(applyAccidentalContext(notes)));
}

const ABCREGEX = /(?:\^{1,2}|_{1,2}|=)?[A-Ga-g][,']*|[zZ]|[[\]|]/g;

type InputSectionProps = {
  abcNotes: string[];
  onNotesChange: (notes: string[]) => void;
};

export default function InputSection({ abcNotes, onNotesChange }: InputSectionProps) {
  const lastNotesFromTypingRef = useRef<string[] | null>(null);
  const { t } = useTranslation('musikisum/educandu-plugin-pitch-analyzer');
  const [inputText, setInputText] = useState(() => abcNotes.join(' '));

  useEffect(() => {
    if (lastNotesFromTypingRef.current === abcNotes) {
      lastNotesFromTypingRef.current = null;
    } else {
      setInputText(abcNotes.join(' '));
    }
  }, [abcNotes]);

  const activePcs = new Set(abcNotes.map(pitchClassOf).filter(pc => pc !== null));

  const handleDeleteAll = () => {
    onNotesChange([]);
  };

  const handleAbcCodeChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const value = event.target.value;
    setInputText(value);
    const rawNotes = value.match(ABCREGEX) || [];
    const notes = processNotes(rawNotes);
    const hasTransformation = rawNotes.length !== notes.length || rawNotes.some((note, i) => note !== notes[i]);
    lastNotesFromTypingRef.current = hasTransformation ? null : notes;
    onNotesChange(notes);
  };

  const handlePianoKeyClick = (abcNote: string, pc: number) => {
    if (activePcs.has(pc)) {
      onNotesChange(processNotes(abcNotes.filter(n => pitchClassOf(n) !== pc)));
    } else {
      onNotesChange(processNotes([...abcNotes, abcNote]));
    }
  };

  return (
    <div className="flex-1">
      <Collapse
        size="small"
        items={[
          {
            key: 'abc-input',
            label: t('abcInputLabel'),
            children: (
              <div className="relative">
                <TextArea
                  value={inputText}
                  rows={6}
                  className="w-full"
                  onChange={handleAbcCodeChange}
                  placeholder={t('abcPlaceholder')}
                />
              </div>
            )
          }
        ]}
      />
      <div className="mt-4 flex items-center justify-center gap-3 overflow-x-auto">
        <Piano activePcs={activePcs} onKeyPress={handlePianoKeyClick} />
        <button
          type="button"
          aria-label={t('deleteAllLabel')}
          className="flex h-20 w-[50px] shrink-0 cursor-pointer items-center justify-center rounded-[4px] border border-[#d9d9d9] bg-white text-[22px] text-[rgba(0,0,0,0.45)] transition-[background,color,border-color] duration-200 ease-[ease] enabled:hovered:border-[#f44336] enabled:hovered:bg-[#f44336] enabled:hovered:text-white enabled:active:border-[#b71c1c] enabled:active:bg-[#b71c1c] enabled:active:text-white disabled:cursor-not-allowed disabled:opacity-40"
          onClick={handleDeleteAll}
          disabled={abcNotes.length === 0}
        >
          <IconTrash />
        </button>
      </div>
    </div>
  );
}
