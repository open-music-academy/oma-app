import React, { useEffect, useRef } from 'react';
import id from '../../../utils/unique-id.js';
import { KeyWhite, KeyWhiteWithBlack } from './keys.tsx';
import { EXERCISE_TYPES, MIDI_NOTE_NAMES } from './constants.ts';
import type { PianoContent } from '../piano-info.tsx';
import type { ExerciseData, KeyColors, PianoSampler, PianoTest, ValueRef } from '../piano-types.ts';

// 0 represents white and black key, 1 respresents white key. Second element is midiValue for white key.
export const pianoLayout = [
  [0, 21],
  [1, 23],
  [0, 24],
  [0, 26],
  [1, 28],
  [0, 29],
  [0, 31],
  [0, 33],
  [1, 35],
  [0, 36],
  [0, 38],
  [1, 40],
  [0, 41],
  [0, 43],
  [0, 45],
  [1, 47],
  [0, 48],
  [0, 50],
  [1, 52],
  [0, 53],
  [0, 55],
  [0, 57],
  [1, 59],
  [0, 60],
  [0, 62],
  [1, 64],
  [0, 65],
  [0, 67],
  [0, 69],
  [1, 71],
  [0, 72],
  [0, 74],
  [1, 76],
  [0, 77],
  [0, 79],
  [0, 81],
  [1, 83],
  [0, 84],
  [0, 86],
  [1, 88],
  [0, 89],
  [0, 91],
  [0, 93],
  [1, 95],
  [0, 96],
  [0, 98],
  [1, 100],
  [0, 101],
  [0, 103],
  [0, 105],
  [1, 107],
  [1, 108]
];

type PianoProps = {
  // The keys' elements by MIDI value
  keys: ValueRef<HTMLElement[]>;
  test: Partial<PianoTest>;
  colors: KeyColors;
  pianoId: string;
  content: PianoContent;
  sampler: ValueRef<PianoSampler | null>;
  inputNote: (midiValue: number) => void;
  activeNotes: ValueRef<number[]>;
  exerciseData: ExerciseData;
  updateKeyStyle: (eventType: string, midiValue: number) => void;
  canShowSolution: boolean;
  hasSamplerLoaded: boolean;
  updateActiveNotes: (eventType: string, midiValue?: number) => void;
  isNoteInputEnabled: ValueRef<boolean>;
  isExercisePlayingRef: ValueRef<boolean>;
  answerMidiValueSequence: number[];
};

const parseMidiValue = (key: HTMLElement) => parseInt(key.dataset.midiValue ?? '', 10);

export default function Piano({
  keys,
  test,
  colors,
  pianoId,
  content,
  sampler,
  inputNote,
  activeNotes,
  exerciseData,
  updateKeyStyle,
  canShowSolution,
  hasSamplerLoaded,
  updateActiveNotes,
  isNoteInputEnabled,
  isExercisePlayingRef,
  answerMidiValueSequence
}: PianoProps) {
  const { keyRange, midiValueSequence } = exerciseData;
  const indicationMidiValue = midiValueSequence ? midiValueSequence[0] : null;
  const piano = useRef<HTMLDivElement>(null);
  const exerciseType = test.exerciseType;
  const keyRangeLayout = pianoLayout.slice(keyRange.first, keyRange.last + 1);

  const getNoteNameFromMidiValue = (midiValue: number) => {
    return MIDI_NOTE_NAMES[midiValue];
  };

  const isBlackKey = (key: HTMLElement) => 'blackKey' in key.dataset;

  const playNote = (midiValue: number) => {
    if (!hasSamplerLoaded) {
      return;
    }
    sampler.current?.triggerAttack(getNoteNameFromMidiValue(midiValue));
  };

  const stopNote = (midiValue: number) => {
    if (!hasSamplerLoaded) {
      return;
    }
    setTimeout(() => {
      sampler.current?.triggerRelease(getNoteNameFromMidiValue(midiValue));
    }, 150);
  };

  const handleMouseDown = (e: MouseEvent) => {
    const key = e.target as HTMLElement;
    if (typeof key.dataset.midiValue === 'undefined') {
      return;
    }
    const midiValue = parseMidiValue(key);

    if (isExercisePlayingRef.current) {
      return;
    }

    updateActiveNotes('Note on', midiValue);

    playNote(midiValue);
  };

  const handleMouseUp = (e: MouseEvent) => {
    const key = e.target as HTMLElement;
    if (typeof key.dataset.midiValue === 'undefined' || isExercisePlayingRef.current) {
      return;
    }

    const midiValue = parseMidiValue(key);

    if (isNoteInputEnabled.current) {
      inputNote(midiValue);
    }

    updateActiveNotes('Note off', midiValue);
    stopNote(midiValue);
  };

  const handleMouseOver = (e: MouseEvent) => {
    const key = e.target as HTMLElement;
    const midiValue = parseMidiValue(key);
    if (isBlackKey(key)) {
      e.preventDefault();
      const parentMidiValue = parseMidiValue(key.parentElement as HTMLElement);
      updateKeyStyle('Note off', parentMidiValue);
      const index = activeNotes.current.indexOf(parentMidiValue);
      if (index !== -1) {
        stopNote(parentMidiValue);
        updateActiveNotes('Note off', parentMidiValue);
      }
    }

    if (content.tests.length === 0 || exerciseType === EXERCISE_TYPES.noteSequence) {
      updateKeyStyle('Note on', midiValue);
    }
  };

  const handleMouseOut = (e: MouseEvent) => {
    const key = e.target as HTMLElement;
    const midiValue = parseMidiValue(key);
    const index = activeNotes.current.indexOf(midiValue);
    if (index !== -1) {
      updateActiveNotes('Note off', midiValue);
      stopNote(midiValue);
    }
    if (
      exerciseType !== EXERCISE_TYPES.interval
      && exerciseType !== EXERCISE_TYPES.chord
      && midiValue !== indicationMidiValue
    ) {
      updateKeyStyle('Note off', midiValue);
    }
  };

  useEffect(() => {
    piano.current?.addEventListener('mousedown', handleMouseDown);
    piano.current?.addEventListener('mouseup', handleMouseUp);

    return function cleanup() {
      piano.current?.removeEventListener('mousedown', handleMouseDown);
      piano.current?.removeEventListener('mouseup', handleMouseUp);
    };
  });

  useEffect(() => {
    const keyElems = piano.current?.querySelectorAll<HTMLElement>('[data-midi-value]') ?? [];
    for (const key of keyElems) {
      key.addEventListener('mouseover', handleMouseOver);
      key.addEventListener('mouseleave', handleMouseOut);
    }
    keys.current = [];
    for (const key of keyElems) {
      keys.current[parseMidiValue(key)] = key;
    }
  });

  // Make sure active keys will be styled via DOM manipulation when note input via midi device has triggered rerender
  useEffect(() => {
    if (exerciseType === EXERCISE_TYPES.noteSequence) {
      for (const midiValue of activeNotes.current) {
        if (!answerMidiValueSequence.includes(midiValue)) {
          const key = keys.current[midiValue];
          key.style.backgroundColor = colors.activeKey;
        }
      }
    }
  });

  return (
    <div
      ref={piano}
      id={pianoId}
      className="mx-auto my-0 flex max-w-[1200px] flex-row flex-nowrap justify-center border-collapse"
    >
      {keyRangeLayout.map((elem, index) => {
        if (elem[0] === 0 && index < keyRangeLayout.length - 1) {
          return (
            <KeyWhiteWithBlack
              colors={colors}
              key={id.create()}
              midiValue={elem[1]}
              exerciseType={exerciseType}
              canShowSolution={canShowSolution}
              midiValueSequence={midiValueSequence}
              answerMidiValueSequence={answerMidiValueSequence}
            />
          );
        }
        return (
          <KeyWhite
            colors={colors}
            key={id.create()}
            midiValue={elem[1]}
            exerciseType={exerciseType}
            canShowSolution={canShowSolution}
            midiValueSequence={midiValueSequence}
            answerMidiValueSequence={answerMidiValueSequence}
          />
        );
      })}
    </div>
  );
}
