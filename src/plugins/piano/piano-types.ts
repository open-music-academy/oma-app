import type { MutableRefObject } from 'react';
import type { EXERCISE_TYPES, INTERVAL_NAMES, INVERSIONS, SEVENTH_CHORDS, TRIADS } from './custom/constants.ts';

// The first and the last white key, as indices of the 52 white keys (not MIDI values)
export type KeyRange = { first: number; last: number };

export type ExerciseType = (typeof EXERCISE_TYPES)[keyof typeof EXERCISE_TYPES];
export type IntervalName = (typeof INTERVAL_NAMES)[number];
export type TriadName = keyof typeof TRIADS;
export type SeventhChordName = (typeof SEVENTH_CHORDS)[number];
export type InversionName = keyof typeof INVERSIONS;

export type IntervalQuality = 'minor' | 'major';
export type IntervalCheckboxStates = Record<IntervalName, boolean | Record<IntervalQuality, boolean>> & {
  all: boolean;
};

export type NoteSequence = {
  abc: string;
  abcNoteNameSequence: string[];
  clef: string;
  filteredAbc: string;
  midiNoteNameSequence: string[];
  midiValueSequence: number[];
  noteRange: KeyRange;
};

// An ear training test. The settings of all exercise types are stored, those of the chosen type apply.
export type PianoTest = {
  exerciseType: ExerciseType | '';
  intervalNoteRange: KeyRange;
  chordNoteRange: KeyRange;
  noteSequenceNoteRange: KeyRange;
  whiteKeysOnly: boolean;
  numberOfNotes: number;
  clef: string;
  isCustomNoteSequence: boolean;
  customNoteSequences: NoteSequence[];
  intervalAllowsLargeIntervals: boolean;
  chordAllowsLargeIntervals: boolean;
  noteSequenceAllowsLargeIntervals: boolean;
  allChordOptions?: boolean;
  directionCheckboxStates: { up: boolean; down: boolean };
  triadCheckboxStates: Record<TriadName, boolean>;
  seventhChordCheckboxStates: Record<SeventhChordName, boolean>;
  inversionCheckboxStates: Record<InversionName, boolean>;
  intervalCheckboxStates: IntervalCheckboxStates;
  noteSequenceCheckboxStates: IntervalCheckboxStates;
};

export type KeyColors = {
  blackKey: string;
  whiteKey: string;
  activeKey: string;
  correct: string;
  answer: string;
  wrong: string;
};

// What a test asks for, as generated for one exercise; without tests, only the keys to show
export type ExerciseData = {
  keyRange: KeyRange;
  clef?: string;
  solution?: string;
  indication?: string;
  indicationMidiValue?: number;
  chordVector?: readonly number[];
  midiValueSequence?: number[];
  abcNoteNameSequence?: string[];
  midiNoteNameSequence?: string[];
};

// The part of Tone.js' Sampler that the piano uses
export type PianoSampler = {
  triggerAttack: (noteName: string) => unknown;
  triggerRelease: (noteName: string) => unknown;
  triggerAttackRelease: (noteNames: string | string[], durationInSeconds: number) => unknown;
  releaseAll: () => unknown;
};

export type ValueRef<T> = MutableRefObject<T>;
