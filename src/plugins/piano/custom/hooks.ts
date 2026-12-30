import * as ut from './utils.ts';
import * as C from './constants.ts';
import id from '../../../utils/unique-id.ts';
import Logger from '../../../common/logger.ts';
import HttpClient from '../../../api-clients/http-client.ts';
import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import type MidiPlayer from 'midi-player-js';
import type { PianoContent } from '../piano-info.tsx';
import type { ExerciseData, IntervalCheckboxStates, KeyRange, PianoSampler, PianoTest } from '../piano-types.ts';

// Shared by all pianos on the page
declare global {
  interface Document {
    midiAccessObj?: MIDIAccess;
    // The pianos whose MIDI input was switched on
    midiPianos?: { id: string; disableMidiInput: (id: string) => void }[];
    toneJsSamplers?: Record<string, PianoSampler>;
  }
}

type SampleType = keyof typeof C.SAMPLE_TYPES;
type MidiPlayerHandler = {
  handleMidiPlayerEvent: (event: MidiPlayer.Event) => void;
  resetAllKeyStyles: () => void;
  updateActiveNotes: (eventType: string, midiValue?: number) => void;
};
type Sequences = [midiValues: number[], midiNoteNames: string[], abcNoteNames: string[]];

const logger = new Logger(import.meta.url);

// Use the Web MIDI API for checking if a MIDI device is connected
// If true, store the Midi Acces Object on browser document object to be accessed by each piano on the page
export function useMidiDevice() {
  const [isMidiDeviceConnected, setIsMidiDeviceConnected] = useState(false);

  useEffect(() => {
    if (!navigator.requestMIDIAccess) {
      return;
    }

    if (isMidiDeviceConnected) {
      return;
    }
    if (typeof document.midiAccessObj !== 'undefined' && document.midiAccessObj.inputs.size > 0) {
      setIsMidiDeviceConnected(true);
      return;
    }
    // Triggers if browser supports Web MIDI API, even if no MIDI device is connected
    function onMIDISuccess(midiAccessObj: MIDIAccess) {
      if (midiAccessObj.inputs.size > 0) {
        setIsMidiDeviceConnected(true);
      }
      if (!document.midiAccessObj) {
        document.midiAccessObj = midiAccessObj;
      }
    }
    function onMIDIFailure(error: unknown) {
      logger.error(error);
    }

    navigator.requestMIDIAccess().then(onMIDISuccess, onMIDIFailure);
  }, [isMidiDeviceConnected]);

  return isMidiDeviceConnected;
}

// Load the midi file defined in midi-piano-editor.js
export function useMidiData(
  src: string,
  clientConfig: { cdnRootUrl: string },
  sourceUrl: string,
  isInternalSourceType: (options: { url: string; cdnRootUrl: string }) => boolean
) {
  const [midiData, setMidiData] = useState<ArrayBuffer | null>(null);

  useEffect(() => {
    if (!src || midiData) {
      return;
    }
    const httpClient = new HttpClient();
    httpClient
      .get(src, {
        responseType: 'arraybuffer',
        withCredentials: isInternalSourceType({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl })
      })
      .then(response => {
        setMidiData(response.data);
      });
  }, [src, midiData, sourceUrl, clientConfig.cdnRootUrl, isInternalSourceType]);

  return midiData;
}

// Initialize midi player if midi data is loaded
export function useMidiPlayer(midiData: ArrayBuffer | null) {
  const midiPlayer = useRef<MidiPlayer.Player | null>(null);
  const midiPlayerHandler = useRef<MidiPlayerHandler>({
    handleMidiPlayerEvent: () => {},
    resetAllKeyStyles: () => {},
    updateActiveNotes: () => {}
  });

  if (!midiPlayer.current && midiData) {
    import('midi-player-js').then(module => {
      const player = new module.default.Player();
      midiPlayer.current = player;
      player.on('midiEvent', (message: MidiPlayer.Event) => {
        midiPlayerHandler.current.handleMidiPlayerEvent(message);
      });
      player.on('endOfFile', () => {
        player.stop();
        midiPlayerHandler.current.resetAllKeyStyles();
        midiPlayerHandler.current.updateActiveNotes('Reset');
      });
      player.loadArrayBuffer(midiData);
    });
  }

  return [midiPlayer, midiPlayerHandler] as const;
}

// Initialize a Tone.js sampler used for playback of any notes
// Store Sampler on browser document object so that it can be accessed by every piano on the page
// Currently only piano samples being used. By including the sampleType variable it will be easy to add further samples like Harpsichord later
export function useToneJsSampler(sampleType: string) {
  const [hasSamplerLoaded, setHasSamplerLoaded] = useState(false);
  const sampler = useRef<PianoSampler | null>(null);

  const setupToneJsSampler = useCallback(() => {
    const instrumentBaseUrls = {
      piano: 'https://tonejs.github.io/audio/salamander/'
    };

    const instrumentUrls = {
      piano: {
        'A0': 'A0.mp3',
        'C1': 'C1.mp3',
        'D#1': 'Ds1.mp3',
        'F#1': 'Fs1.mp3',
        'A1': 'A1.mp3',
        'C2': 'C2.mp3',
        'D#2': 'Ds2.mp3',
        'F#2': 'Fs2.mp3',
        'A2': 'A2.mp3',
        'C3': 'C3.mp3',
        'D#3': 'Ds3.mp3',
        'F#3': 'Fs3.mp3',
        'A3': 'A3.mp3',
        'C4': 'C4.mp3',
        'D#4': 'Ds4.mp3',
        'F#4': 'Fs4.mp3',
        'A4': 'A4.mp3',
        'C5': 'C5.mp3',
        'D#5': 'Ds5.mp3',
        'F#5': 'Fs5.mp3',
        'A5': 'A5.mp3',
        'C6': 'C6.mp3',
        'D#6': 'Ds6.mp3',
        'F#6': 'Fs6.mp3',
        'A6': 'A6.mp3',
        'C7': 'C7.mp3',
        'D#7': 'Ds7.mp3',
        'F#7': 'Fs7.mp3',
        'A7': 'A7.mp3',
        'C8': 'C8.mp3'
      }
    };

    import('tone').then(Tone => {
      const newSampler = new Tone.Sampler({
        urls: instrumentUrls[sampleType as SampleType],
        onload: () => {
          setHasSamplerLoaded(true);
          sampler.current = newSampler;
        },
        baseUrl: instrumentBaseUrls[sampleType as SampleType]
      }).toDestination();
      document.toneJsSamplers = { ...document.toneJsSamplers, [sampleType]: newSampler };
    });
  }, [sampleType]);

  useEffect(() => {
    if (document.toneJsSamplers?.[sampleType]) {
      if (!hasSamplerLoaded) {
        setHasSamplerLoaded(true);
        sampler.current = document.toneJsSamplers[sampleType];
      }
      return;
    }

    if (!document.toneJsSamplers) {
      document.toneJsSamplers = {};
    }

    setupToneJsSampler();
  }, [hasSamplerLoaded, setHasSamplerLoaded, sampleType, setupToneJsSampler]);

  return [sampler, hasSamplerLoaded] as const;
}

// Set unique pianoId which does not start with a number character for use as CSS selector in manageSiblingPianosMidiInput in piano-display.tsx
export function usePianoId(defaultValue: string) {
  const [pianoId, setPianoId] = useState(defaultValue);

  useEffect(() => {
    const newId = `ID${id.create()}`;
    setPianoId(newId);
  }, []);

  return pianoId;
}

// Generate ear training exercise data
export function useExercise(content: PianoContent, currentTestIndex: number, currentExerciseIndex: number) {
  const currentTest = useCallback(() => content.tests[currentTestIndex], [content.tests, currentTestIndex]);

  // Used for interval and noteSequence exercise modes. Chord mode has own method. NoteRange (defined with slider in editor) becomes rendered piano keyRange.
  // Both noteRange and keyRange are defined with white key indices (not midi values) for first and last key. Example: For full keyRange (52 white keys), will be {first: 0, last: 51}
  // Checks if noteRange is too narrow for exercise and if so widens it.
  const getKeyRange = useCallback(
    (params: { intervalVectors?: number[]; midiNoteNameSequence?: string[]; noteRange: KeyRange }) => {
      const { intervalVectors, midiNoteNameSequence, noteRange } = params;
      const test = currentTest();

      let [firstKeyRangeMidiValue, lastKeyRangeMidiValue] = ut.getBorderKeyRangeMidiValues(noteRange);

      [firstKeyRangeMidiValue, lastKeyRangeMidiValue] = ut.widenKeyRangeIfNeeded({
        test,
        intervalVectors,
        noteRange,
        midiNoteNameSequence
      });

      // Make sure widened keyRange is part of actual piano key range
      [firstKeyRangeMidiValue, lastKeyRangeMidiValue] = ut.shiftKeyRangeIfNeeded(
        firstKeyRangeMidiValue,
        lastKeyRangeMidiValue
      );

      // Make sure first and last midi value belongs to white key
      firstKeyRangeMidiValue = C.WHITE_KEYS_MIDI_VALUES.includes(firstKeyRangeMidiValue)
        ? firstKeyRangeMidiValue
        : firstKeyRangeMidiValue - 1;
      lastKeyRangeMidiValue = C.WHITE_KEYS_MIDI_VALUES.includes(lastKeyRangeMidiValue)
        ? lastKeyRangeMidiValue
        : lastKeyRangeMidiValue + 1;

      // Convert midi values to white key indices which are needed for rendering piano
      return {
        first: C.WHITE_KEYS_MIDI_VALUES.indexOf(firstKeyRangeMidiValue),
        last: C.WHITE_KEYS_MIDI_VALUES.indexOf(lastKeyRangeMidiValue)
      };
    },
    [currentTest]
  );

  const getKeyRangeForChordMode = useCallback(
    (noteRange: KeyRange, chordVectors: number[][]) => {
      let [firstKeyRangeMidiValue, lastKeyRangeMidiValue] = ut.getBorderKeyRangeMidiValues(noteRange);

      for (const chordVector of chordVectors) {
        [firstKeyRangeMidiValue, lastKeyRangeMidiValue] = ut.widenKeyRangeIfNeeded({
          test: currentTest(),
          chordVector,
          noteRange
        });
      }

      return {
        first: C.WHITE_KEYS_MIDI_VALUES.indexOf(firstKeyRangeMidiValue),
        last: C.WHITE_KEYS_MIDI_VALUES.indexOf(lastKeyRangeMidiValue)
      };
    },
    [currentTest]
  );

  // Get interval vectors used to generate subsequent notes in interval and noteSequence mode. Example: vector 7 is perfect fifth
  const getIntervalVectors = useCallback((test: PianoTest, intervalCheckboxStates: IntervalCheckboxStates) => {
    if (intervalCheckboxStates.all) {
      return C.INTERVAL_VECTORS.all;
    }

    const intervalVectors: number[] = [];

    for (const interval of C.INTERVAL_NAMES) {
      const state = intervalCheckboxStates[interval];
      const vector = C.INTERVAL_VECTORS[interval];
      if (typeof state === 'object' && typeof vector === 'object') {
        // If only white keys are used in random note sequence mode, you can not check minor or major type of interval in editor.
        // In this case only minor interval type vector is included.
        // If minor interval type vector leads to black key, minor interval type vector + 1 (major interval type vector) will be used to generate new note.
        if (ut.usesWhiteKeysOnly(test)) {
          (state.minor || state.major) && intervalVectors.push(vector.minor);
        } else {
          state.minor && intervalVectors.push(vector.minor);
          state.major && intervalVectors.push(vector.major);
        }
      } else if (state && typeof vector === 'number') {
        intervalVectors.push(vector);
      }
    }
    return intervalVectors;
  }, []);

  const getSequencesForIntervalMode = useCallback(
    (keyRange: KeyRange, intervalVectors: number[]): Sequences => {
      const test = currentTest();
      const midiValueSequence: number[] = [];
      const abcNoteNameSequence: string[] = [];
      const midiNoteNameSequence: string[] = [];

      let indicationMidiValue = ut.getIndicationMidiValue(keyRange);
      const [useVectorUpOnly, useVectorDownOnly] = ut.getVectorDirections(test);
      const vector = ut.getVector(intervalVectors);
      const vectorWithDirection = ut.getVectorWithDirection(vector, useVectorUpOnly, useVectorDownOnly);

      let nextMidiValue = indicationMidiValue + vectorWithDirection;

      if (!ut.isInRange(keyRange, nextMidiValue)) {
        indicationMidiValue = ut.adjustIndicationMidiValue(keyRange, vectorWithDirection);
        nextMidiValue = indicationMidiValue + vectorWithDirection;
      }

      if (ut.allowsLargeIntervals(test)) {
        const possibleNextMidiValues = ut.getPossibleNextMidiValues(indicationMidiValue, vectorWithDirection, keyRange);
        if (possibleNextMidiValues.length !== 0) {
          nextMidiValue = ut.randomArrayElem(possibleNextMidiValues);
        }
      }

      midiValueSequence.push(indicationMidiValue);
      abcNoteNameSequence.push(C.ABC_NOTE_NAMES[indicationMidiValue]);
      midiNoteNameSequence.push(C.MIDI_NOTE_NAMES[indicationMidiValue]);

      midiValueSequence.push(nextMidiValue);
      abcNoteNameSequence.push(C.ABC_NOTE_NAMES[nextMidiValue]);
      midiNoteNameSequence.push(C.MIDI_NOTE_NAMES[nextMidiValue]);

      return [midiValueSequence, midiNoteNameSequence, abcNoteNameSequence];
    },
    [currentTest]
  );

  const getSequencesForRandomNoteSequenceMode = useCallback(
    (keyRange: KeyRange, intervalVectors: number[]): Sequences => {
      const test = currentTest();

      const midiValueSequence: number[] = [];
      const abcNoteNameSequence: string[] = [];
      const midiNoteNameSequence: string[] = [];

      const [indicationMidiValue, firstVector] = ut.getIndicationMidiValueAndFirstVector(
        test,
        keyRange,
        intervalVectors
      );

      midiValueSequence.push(indicationMidiValue);
      abcNoteNameSequence.push(C.ABC_NOTE_NAMES[indicationMidiValue]);
      midiNoteNameSequence.push(C.MIDI_NOTE_NAMES[indicationMidiValue]);

      let currentMidiValue = indicationMidiValue;
      // - 1 since first note (indication) has already been generated
      const numberOfNotes = currentTest().numberOfNotes - 1;

      for (let i = 0; i < numberOfNotes; i += 1) {
        const nextMidiValue = ut.getNextNoteSequenceVectorAndMidiValue(
          test,
          currentMidiValue,
          keyRange,
          intervalVectors,
          firstVector,
          i
        );

        midiValueSequence.push(nextMidiValue);
        abcNoteNameSequence.push(C.ABC_NOTE_NAMES[nextMidiValue]);
        midiNoteNameSequence.push(C.MIDI_NOTE_NAMES[nextMidiValue]);

        currentMidiValue = nextMidiValue;
      }

      return [midiValueSequence, midiNoteNameSequence, abcNoteNameSequence];
    },
    [currentTest]
  );

  const getSequencesAndChordVector = useCallback(
    (keyRange: KeyRange, chordVectors: number[][]): [...Sequences, chordVector: number[]] => {
      let midiValueSequence: number[] = [];
      const [firstKeyRangeMidiValue, lastKeyRangeMidiValue] = ut.getBorderKeyRangeMidiValues(keyRange);

      // In chord mode indication key is always bass note. Make sure bassNote key is in lower half of keyRange
      const bassNoteMidiValue = ut.randomIntBetween(
        firstKeyRangeMidiValue,
        (firstKeyRangeMidiValue + lastKeyRangeMidiValue) / 2
      );
      midiValueSequence.push(bassNoteMidiValue);

      // Example: chordVector for dominantseventh chord is [4, 7, 10]
      const chordVector = ut.randomArrayElem(chordVectors);

      for (let i = 0; i < chordVector.length; i += 1) {
        const nextMidiValue = ut.getNextChordMidiValue(currentTest(), bassNoteMidiValue, chordVector[i], keyRange);
        midiValueSequence.push(nextMidiValue);
      }

      midiValueSequence = ut.sortLowToHigh(midiValueSequence);

      const abcNoteNameSequence = midiValueSequence.map(value => C.ABC_NOTE_NAMES[value]);
      const midiNoteNameSequence = midiValueSequence.map(value => C.MIDI_NOTE_NAMES[value]);

      return [midiValueSequence, midiNoteNameSequence, abcNoteNameSequence, chordVector];
    },
    [currentTest]
  );

  const getSolution = useCallback((abcNoteNameSequence: string[]) => {
    let solution = '';
    for (const noteName of abcNoteNameSequence) {
      solution += noteName;
    }
    return solution;
  }, []);

  const getChordVectors = useCallback(() => {
    const chordVectors: number[][] = [];
    const test = currentTest();
    const checkedKeys = <Key extends string>(states: Record<Key, boolean>) =>
      (Object.keys(states) as Key[]).filter(key => states[key]);
    const triads = checkedKeys(test.triadCheckboxStates);
    const seventhChords = checkedKeys(test.seventhChordCheckboxStates);

    for (const inversion of checkedKeys(test.inversionCheckboxStates)) {
      // Filter since triad does not have third inversion like seventh chord
      chordVectors.push(...triads.map(triad => C.CHORD_VECTORS.triads[triad][inversion]).filter(elem => !!elem));
      chordVectors.push(...seventhChords.map(seventhChord => C.CHORD_VECTORS.seventhChords[seventhChord][inversion]));
    }

    return chordVectors;
  }, [currentTest]);

  const getData = useCallback((): ExerciseData => {
    if (content.tests.length === 0) {
      return {
        keyRange: content.keyRange as KeyRange
      };
    }

    const test = currentTest();

    if (ut.isCustomNoteSequenceExercise(test)) {
      const noteSequence = currentTest().customNoteSequences[currentExerciseIndex];
      const midiNoteNameSequence = noteSequence.midiNoteNameSequence;
      const keyRange = getKeyRange({ midiNoteNameSequence, noteRange: noteSequence.noteRange });

      return {
        keyRange,
        midiNoteNameSequence,
        clef: noteSequence.clef,
        solution: noteSequence.filteredAbc,
        indication: noteSequence.abcNoteNameSequence[0],
        midiValueSequence: noteSequence.midiValueSequence,
        abcNoteNameSequence: noteSequence.abcNoteNameSequence,
        indicationMidiValue: noteSequence.midiValueSequence[0]
      };
    }

    if (ut.isRandomNoteSequenceExercise(test)) {
      const intervalCheckboxStates = test.noteSequenceCheckboxStates;
      const intervalVectors = getIntervalVectors(test, intervalCheckboxStates);
      const keyRange = getKeyRange({ intervalVectors, noteRange: test.noteSequenceNoteRange });
      const [midiValueSequence, midiNoteNameSequence, abcNoteNameSequence] = getSequencesForRandomNoteSequenceMode(
        keyRange,
        intervalVectors
      );
      const solution = getSolution(abcNoteNameSequence);

      return {
        keyRange,
        solution,
        clef: test.clef,
        midiValueSequence,
        abcNoteNameSequence,
        midiNoteNameSequence,
        indication: abcNoteNameSequence[0],
        indicationMidiValue: midiValueSequence[0]
      };
    }

    if (ut.isIntervalExercise(test)) {
      const checkboxStates = test.intervalCheckboxStates;
      const intervalVectors = getIntervalVectors(test, checkboxStates);
      const keyRange = getKeyRange({ intervalVectors, noteRange: test.intervalNoteRange });
      const [midiValueSequence, midiNoteNameSequence, abcNoteNameSequence] = getSequencesForIntervalMode(
        keyRange,
        intervalVectors
      );

      return {
        keyRange,
        midiValueSequence,
        abcNoteNameSequence,
        midiNoteNameSequence,
        indication: abcNoteNameSequence[0],
        indicationMidiValue: midiValueSequence[0]
      };
    }

    if (ut.isChordExercise(test)) {
      const chordVectors = getChordVectors();
      const keyRange = getKeyRangeForChordMode(test.chordNoteRange, chordVectors);
      const [midiValueSequence, midiNoteNameSequence, abcNoteNameSequence, chordVector] = getSequencesAndChordVector(
        keyRange,
        chordVectors
      );

      return {
        keyRange,
        chordVector,
        midiValueSequence,
        abcNoteNameSequence,
        midiNoteNameSequence,
        indication: abcNoteNameSequence[0],
        indicationMidiValue: midiValueSequence[0]
      };
    }
    // Never runs. Here for ESLint rule consistent return
    return {
      keyRange: content.keyRange as KeyRange
    };
  }, [
    currentTest,
    getKeyRange,
    getSolution,
    getChordVectors,
    content.keyRange,
    getIntervalVectors,
    currentExerciseIndex,
    content.tests.length,
    getKeyRangeForChordMode,
    getSequencesAndChordVector,
    getSequencesForIntervalMode,
    getSequencesForRandomNoteSequenceMode
  ]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: carried over from an eslint-disable comment
  const defaultData = useMemo(() => {
    return {
      abcNoteNameSequence: [],
      keyRange: getData().keyRange,
      indication: '',
      solution: ''
    };
  }, []);

  // If getData was called as useState callback, server and client would generate different indicationMidiValues,
  // which would result in blue indication piano key changing on page load.
  const [exerciseData, setExerciseData] = useState<ExerciseData>(defaultData);

  useEffect(() => {
    setExerciseData(() => getData());
  }, [currentTestIndex, getData]);

  return exerciseData;
}
