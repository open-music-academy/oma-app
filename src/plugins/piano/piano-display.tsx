import Piano from './custom/piano.tsx';
import * as ut from './custom/utils.ts';
import * as C from './custom/constants.ts';
import StopIcon from './icons/stop-icon.tsx';
import CustomSwitch from './custom/switch.tsx';
import { useTranslation } from 'react-i18next';
import BackspaceIcon from './icons/backspace-icon.tsx';
import { Slider } from '../../components/slider.tsx';
import { Radio } from '../../components/radio.tsx';
import { InputNumber } from '../../components/input-number.tsx';
import { Button } from '../../components/ui/button.tsx';
import React, { useEffect, useRef, useState } from 'react';
import AbcNotation from '../../components/abc-notation.tsx';
import ClientConfig from '../../bootstrap/client-config.ts';
import CardSelector from '../../components/card-selector.tsx';
import { useService } from '../../components/container-context.js';
import PlayIcon from '../../components/icons/media-player/play-icon.tsx';
import PauseIcon from '../../components/icons/media-player/pause-icon.tsx';
import { getAccessibleUrl, isInternalSourceType } from '../../utils/source-utils.ts';
import {
  useMidiData,
  usePianoId,
  useToneJsSampler,
  useMidiDevice,
  useExercise,
  useMidiPlayer
} from './custom/hooks.ts';
import { testsControlPanelClassName } from '../../components/utility-classes.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { PianoContent } from './piano-info.tsx';
import type MidiPlayer from 'midi-player-js';
import type { PianoTest } from './piano-types.ts';

export default function PianoDisplay({ content }: SectionDisplayProps<PianoContent>) {
  const clientConfig = useService(ClientConfig) as { cdnRootUrl: string };

  const keys = useRef<HTMLElement[]>([]);
  const activeNotes = useRef<number[]>([]);
  const RadioGroup = Radio.Group;
  const RadioButton = Radio.Button;
  const noteDurationRef = useRef(2000);
  const isMidiInputEnabled = useRef(false);
  const switchOffMidiInputRef = useRef(() => {});
  const isNoteInputEnabled = useRef(false);
  const isExercisePlayingRef = useRef(false);
  const playExerciseMode = useRef('successive');
  const [currentTestIndex, setCurrentTestIndex] = useState(0);
  const [canShowSolution, setCanShowSolution] = useState(false);
  const { t } = useTranslation('benewagner/educandu-plugin-piano');
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [playExerciseStartIndex, setPlayExerciseStartIndex] = useState(0);
  const { sourceUrl, midiTrackTitle, tests, sampleType } = content;
  const colors = { ...C.KEY_COLORS };

  const src = getAccessibleUrl({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });

  // Custom hooks returning state/ref variables
  const pianoId = usePianoId('default'); // state
  const isMidiDeviceConnected = useMidiDevice(); // state
  const midiData = useMidiData(src, clientConfig, sourceUrl, isInternalSourceType); // state
  const [midiPlayer, midiPlayerHandler] = useMidiPlayer(midiData); // [ref, ref]
  const [sampler, hasSamplerLoaded] = useToneJsSampler(sampleType); // [ref, state]
  const exerciseData = useExercise(content, currentTestIndex, currentExerciseIndex); // state

  const { clef, keyRange, solution, indication, chordVector, indicationMidiValue } = exerciseData;

  const chord = C.CHORD_VECTOR_MAP.get(JSON.stringify(chordVector));

  const answerAbcNoteNameSequenceRef = useRef<string[]>([]);
  const [answerAbc, setAnswerAbc] = useState('');
  const [answerMidiValueSequence, setAnswerMidiValueSequence] = useState<number[]>([]);

  // Without tests, there is nothing but the keyboard
  const currentTest = tests[currentTestIndex] ?? ({} as Partial<PianoTest> as PianoTest);
  const { exerciseType, customNoteSequences } = currentTest;

  const testCards = tests.map((test, index) => ({
    label: (index + 1).toString(),
    tooltip: t('testNumber', { number: index + 1 })
  }));

  const getEventTypeFromMidiCommand = (command: number, velocity: number) => {
    switch (command) {
      case C.MIDI_COMMANDS.noteOn:
        if (velocity > 0) {
          return C.EVENT_TYPES.noteOn;
        }
        return C.EVENT_TYPES.noteOff;
      case C.MIDI_COMMANDS.noteOff:
        return C.EVENT_TYPES.noteOff;
      default:
        return '';
    }
  };

  // Keep track of active notes for midi player events as well as midi device and mouse input
  const updateActiveNotes = (eventType: string, midiValue = -1) => {
    const arr = activeNotes.current;
    const index = arr.indexOf(midiValue);
    if (eventType === 'Note on') {
      if (index === -1) {
        arr.push(midiValue);
      }
    }
    if (eventType === 'Note off') {
      if (index !== -1) {
        arr.splice(index, 1);
      }
    }
    if (eventType === 'Reset') {
      arr.length = 0;
    }
  };

  function playOrStopNote(eventType: string, noteName: string) {
    switch (eventType) {
      case 'Note on':
        sampler.current?.triggerAttack(noteName);
        break;
      case 'Note off':
        sampler.current?.triggerRelease(noteName);
        break;
      default:
        break;
    }
  }

  const playExercise = async () => {
    const { midiNoteNameSequence } = exerciseData;
    if (isExercisePlayingRef.current || !sampler.current || !midiNoteNameSequence) {
      return;
    }
    isExercisePlayingRef.current = true;
    if (exerciseType !== C.EXERCISE_TYPES.noteSequence && playExerciseMode.current === 'simultaneous') {
      await ut.playNotesSimultaneously(sampler.current, midiNoteNameSequence, noteDurationRef, isExercisePlayingRef);
      return;
    }

    ut.playNotesSuccessively(
      sampler.current,
      midiNoteNameSequence,
      noteDurationRef,
      isExercisePlayingRef,
      playExerciseStartIndex
    );
  };

  const resetEarTrainingControls = ({ changeTest = false } = {}) => {
    setAnswerAbc('');
    setCanShowSolution(false);
    setPlayExerciseStartIndex(0);
    isExercisePlayingRef.current = false;
    answerAbcNoteNameSequenceRef.current.length = 0;
    setAnswerMidiValueSequence([]);

    if (changeTest) {
      setCurrentExerciseIndex(0);
      return;
    }

    if (ut.isCustomNoteSequenceExercise(currentTest) && customNoteSequences.length - 1 < currentExerciseIndex + 1) {
      setCurrentExerciseIndex(0);
      return;
    }
    setCurrentExerciseIndex(prev => prev + 1);
  };

  const resetAllKeyStyles = () => {
    const midiValueSequence = exerciseData.midiValueSequence;
    for (const key of keys.current) {
      if (typeof key !== 'undefined' && !midiValueSequence?.includes(parseInt(key.dataset.midiValue ?? '', 10))) {
        key.style.backgroundColor = key.dataset.defaultColor ?? '';
      }
    }
  };

  const updateKeyStyle = (eventType: string, midiValue: number) => {
    const key = keys.current[midiValue];
    if (typeof key === 'undefined' || (!ut.isNoteSequenceExercise(currentTest) && isNoteInputEnabled.current)) {
      return;
    }

    if (eventType === C.EVENT_TYPES.noteOn) {
      key.style.backgroundColor = colors.activeKey;
    }
    if (eventType === C.EVENT_TYPES.noteOff && midiValue !== indicationMidiValue) {
      key.style.backgroundColor = key.dataset.defaultColor ?? '';
    }
    if (eventType === C.EVENT_TYPES.toggle) {
      key.style.backgroundColor =
        key.style.backgroundColor === colors.activeKey ? (key.dataset.defaultColor ?? '') : colors.activeKey;
    }
  };

  const updateAnswerAbc = () => {
    setAnswerAbc(() => {
      let inputString = '';
      for (const abcNoteName of answerAbcNoteNameSequenceRef.current) {
        inputString += abcNoteName;
      }
      return inputString;
    });
  };

  const inputNote = (midiValue: number) => {
    const { midiValueSequence = [], abcNoteNameSequence = [] } = exerciseData;

    if (canShowSolution || ut.isKeyOutOfRange(keyRange, midiValue)) {
      return;
    }

    // Don't allow to input more notes than needed. Max note input number is number of solution notes - 1: First note (indication) can not be input or deleted
    const isAnswerComplete = ut.isAnswerComplete({
      test: currentTest,
      answerMidiValueSequence,
      midiValueSequence,
      answerAbcNoteNameSequenceRef,
      abcNoteNameSequence
    });

    if (!ut.isNoteSequenceExercise(currentTest)) {
      // Toggle answer key
      if (answerMidiValueSequence.includes(midiValue)) {
        setAnswerMidiValueSequence(prev => {
          const arr = [...prev];
          const index = arr.indexOf(midiValue);
          arr.splice(index, 1);
          return arr;
        });
      } else if (!isAnswerComplete) {
        setAnswerMidiValueSequence(prev => {
          const arr = [...prev];
          arr.push(midiValue);
          return arr;
        });
      } else {
        return;
      }
    }

    // ____Note sequence mode only from here____

    if (isAnswerComplete) {
      return;
    }
    const autoAbcNoteName = C.ABC_NOTE_NAMES[midiValue];
    const solutionAbcNoteName = abcNoteNameSequence[answerAbcNoteNameSequenceRef.current.length + 1];
    const solutionMidiValue = midiValueSequence[answerAbcNoteNameSequenceRef.current.length + 1];
    const isCorrect = midiValue === solutionMidiValue;

    // Make sure same accidental type note is rendered for chromatic notes as in solution
    answerAbcNoteNameSequenceRef.current.push(isCorrect ? solutionAbcNoteName : autoAbcNoteName);

    updateAnswerAbc();
  };

  const deleteNote = () => {
    answerAbcNoteNameSequenceRef.current.pop();
    updateAnswerAbc();
  };

  function handleMidiDeviceEvent(message: MIDIMessageEvent) {
    // Midi input !== note input
    if (!isMidiInputEnabled.current || !message.data) {
      return;
    }
    const midiValue = message.data[1];
    const noteName = ut.getNoteNameFromMidiValue(midiValue);
    const command = message.data[0];
    const velocity = message.data.length > 2 ? message.data[2] : 0;
    const eventType = getEventTypeFromMidiCommand(command, velocity);

    updateActiveNotes(eventType, midiValue);
    playOrStopNote(eventType, noteName);
    updateKeyStyle(eventType, midiValue);

    if (isNoteInputEnabled.current && eventType === C.EVENT_TYPES.noteOn) {
      inputNote(midiValue);
    }
  }

  const updateMidiMessageHandlers = () => {
    if (isMidiDeviceConnected && document.midiAccessObj) {
      for (const input of document.midiAccessObj.inputs.values()) {
        input.onmidimessage = handleMidiDeviceEvent;
      }
    }
  };

  function handleMidiPlayerEvent(message: MidiPlayer.Event) {
    if (!['Note on', 'Note off'].includes(message.name)) {
      return;
    }
    const { noteNumber: midiValue = -1, velocity = 0, noteName = '' } = message;
    const isNoteOn = message.name === 'Note on' && velocity > 0;
    const eventType = isNoteOn ? C.EVENT_TYPES.noteOn : C.EVENT_TYPES.noteOff;

    playOrStopNote(eventType, noteName);
    updateKeyStyle(eventType, midiValue);
    updateActiveNotes(eventType, midiValue);
  }

  const startMidiPlayer = () => {
    if (midiPlayer.current && !midiPlayer.current.isPlaying()) {
      midiPlayer.current.play();
    }
  };

  const pauseMidiPlayer = () => {
    if (!midiPlayer.current) {
      return;
    }
    if (!midiPlayer.current.isPlaying()) {
      return;
    }
    midiPlayer.current.pause();
    sampler.current?.releaseAll();
  };

  const stopMidiPlayer = () => {
    if (midiPlayer.current) {
      midiPlayer.current.stop();
    }
    sampler.current?.releaseAll();
    resetAllKeyStyles();
    updateActiveNotes('Reset');
  };

  // Stored in browser document object to be called from sibling pianos
  // Disable MIDI device input when sibling piano midi input switch is set active
  const disableMidiInput = (id: string) => {
    // Prevent piano from disabling itself
    if (id === pianoId) {
      return;
    }
    isMidiInputEnabled.current = false;
    switchOffMidiInputRef.current();
    resetAllKeyStyles();
  };

  // Disable midi input for sibling pianos when midi input switch is activated
  const manageSiblingPianosMidiInput = () => {
    if (pianoId === 'default' || !isMidiDeviceConnected || !isMidiInputEnabled.current) {
      return;
    }

    // Pianos that have been deleted are dropped
    document.midiPianos = (document.midiPianos ?? [])
      .filter(piano => piano.id !== pianoId && !!document.querySelector(`#${piano.id}`))
      .concat({ id: pianoId, disableMidiInput });

    for (const piano of document.midiPianos) {
      piano.disableMidiInput(pianoId);
    }
  };

  const handleSwitchClick = (isChecked: boolean) => {
    isMidiInputEnabled.current = isChecked;
    updateActiveNotes('Reset');
    updateMidiMessageHandlers();
    manageSiblingPianosMidiInput();
  };

  const handleTestCardSelected = (testIndex: number) => {
    if (currentTestIndex !== testIndex) {
      setCurrentTestIndex(testIndex);
      resetEarTrainingControls({ changeTest: true });
    }
  };

  const renderMidiPlayerControls = () => (
    <div className="mb-[0.3rem] flex [justify-content:left] gap-[0.2rem] [padding:0_0_0.5rem_0]">
      <Button aria-label="Play MIDI" variant="outline" onClick={startMidiPlayer} size="icon">
        <PlayIcon />
      </Button>
      <Button aria-label="Pause MIDI" variant="outline" onClick={pauseMidiPlayer} size="icon">
        <PauseIcon />
      </Button>
      <Button aria-label="Stop MIDI" variant="outline" onClick={stopMidiPlayer} size="icon">
        <StopIcon />
      </Button>
    </div>
  );

  const renderMidiInputSwitch = () => (
    <div className="mt-2 flex items-center gap-2">
      <div>{t('midiInput')}</div>
      <CustomSwitch handleSwitchClick={handleSwitchClick} switchOffRef={switchOffMidiInputRef} />
    </div>
  );

  const renderMidiTrackTitle = () => <div className="ml-[0.1rem] flex [justify-content:left]">{midiTrackTitle}</div>;

  const renderPlayExerciseModeRadioGroup = () => (
    <div className="mb-2 w-full [padding:0.5rem_0]">
      <RadioGroup defaultValue="successive" className="w-full">
        <RadioButton
          className="w-[50%]"
          value="successive"
          onChange={() => {
            playExerciseMode.current = 'successive';
          }}
        >
          {t('successive')}
        </RadioButton>
        <RadioButton
          className="w-[50%]"
          value="simultaneous"
          onChange={() => {
            playExerciseMode.current = 'simultaneous';
          }}
        >
          {t('simultaneous')}
        </RadioButton>
      </RadioGroup>
    </div>
  );

  const renderNoteSequenceControls = () => {
    return (
      <div className="mb-2 flex w-full items-center [justify-content:left] [padding:8px_0]">
        <div className="mr-2 ml-[0.3rem] w-fit whitespace-nowrap">{`${t('playFromNote')}:`}</div>
        <InputNumber
          className="flex-1"
          value={playExerciseStartIndex + 1}
          min={1}
          max={exerciseData.abcNoteNameSequence?.length}
          onChange={value => {
            setPlayExerciseStartIndex(Number(value) - 1);
          }}
        />
      </div>
    );
  };

  const formatter = (value: number) => `${(value / 1000).toFixed(1)}s`;

  const renderEarTrainingControls = (test: PianoTest) => (
    <div className="flex flex-col items-center text-center">
      <div className="relative mb-[0.8rem] flex h-[3.8rem] w-full justify-center">
        <h5 className="absolute w-fit whitespace-nowrap">{`${t('earTraining')}: ${t(exerciseType)} ${ut.usesWhiteKeysOnly(currentTest) ? `(${t('whiteKeysOnly')})` : ''}`}</h5>
      </div>
      <div className="mb-[0.8rem] flex gap-[0.2rem]">
        <Button aria-label="Play exercise" variant="outline" onClick={playExercise} size="icon">
          <PlayIcon />
        </Button>
        <Button
          aria-label="Stop exercise"
          variant="outline"
          onClick={() => {
            isExercisePlayingRef.current = false;
          }}
          size="icon"
        >
          <StopIcon />
        </Button>
      </div>
      <div className="w-full">
        <div className="flex items-center justify-center">
          <div className="mr-2 ml-[0.3rem] w-fit whitespace-nowrap">{`${t('noteDuration')}:`}</div>
          <div className="w-full">
            <Slider
              tooltip={{ formatter }}
              defaultValue={2000}
              min={200}
              max={4000}
              step={100}
              onChange={value => {
                noteDurationRef.current = value as number;
              }}
            />
          </div>
        </div>
        {ut.isNoteSequenceExercise(test) && renderNoteSequenceControls()}
        {!ut.isNoteSequenceExercise(test) && renderPlayExerciseModeRadioGroup()}
        <div className="flex w-full justify-center gap-[0.3rem]">
          <Button
            variant="outline"
            className="w-full"
            onClick={() => {
              setCanShowSolution(prev => !prev);
            }}
          >
            {canShowSolution ? t('hideSolution') : t('showSolution')}
          </Button>
          <Button variant="outline" className="w-full" onClick={() => resetEarTrainingControls()}>
            {t('newExercise')}
          </Button>
        </div>
      </div>
    </div>
  );

  useEffect(() => {
    if (isMidiInputEnabled.current) {
      updateMidiMessageHandlers();
    }
    manageSiblingPianosMidiInput();
  });

  // Set event handlers for midiPlayer
  // biome-ignore lint/correctness/useExhaustiveDependencies: carried over from an eslint-disable comment
  useEffect(() => {
    midiPlayerHandler.current.updateActiveNotes = updateActiveNotes;
    midiPlayerHandler.current.handleMidiPlayerEvent = handleMidiPlayerEvent;
    midiPlayerHandler.current.resetAllKeyStyles = resetAllKeyStyles;
  }, []);

  useEffect(() => {
    return function cleanUp() {
      if (midiPlayer.current && hasSamplerLoaded && sampler) {
        midiPlayer.current.stop();
        sampler.current?.releaseAll();
      }
    };
  });

  useEffect(() => {
    if (isMidiDeviceConnected && document.midiAccessObj) {
      for (const input of document.midiAccessObj.inputs.values()) {
        input.onmidimessage = null;
      }
    }
  }, [isMidiDeviceConnected]);

  return (
    <React.Fragment>
      {testCards.length > 1 && (
        <div className={testsControlPanelClassName}>
          <div className="mb-4">
            <CardSelector
              cards={testCards}
              onCardSelected={handleTestCardSelected}
              selectedCardIndex={currentTestIndex}
              treatSelectedCardAsVisited
            />
          </div>
        </div>
      )}
      <div className="pb-4">
        {ut.isNoteSequenceExercise(currentTest) && (
          <div className="flex">
            <div className="w-[65%] phone:w-full mx-auto my-0 ml-0 max-w-full text-left">
              <div className="flex items-center gap-2">
                <CustomSwitch
                  handleSwitchClick={isChecked => {
                    isNoteInputEnabled.current = isChecked;
                  }}
                  isNoteInputEnabled={isNoteInputEnabled}
                />
                <div>{t('noteInput')}</div>
              </div>
              <div className="flex min-h-28 flex-col justify-center">
                <AbcNotation abcCode={`L:1/4 \n K:C ${clef} \n ${indication + answerAbc}`} />
              </div>
              <Button
                aria-label="Delete note"
                variant="outline"
                onClick={deleteNote}
                className="flex min-w-12 items-center [justify-content:right] p-[0.5rem]"
                size="icon"
              >
                <BackspaceIcon />
              </Button>
            </div>
            <div className="w-[65%] phone:w-full absolute left-[50%] mx-auto my-0 max-w-full text-left">
              <div>{canShowSolution ? t('solution') : t('firstNote')}</div>
              <div className="flex min-h-28 flex-col justify-center">
                <AbcNotation abcCode={`L:1/4 \n K:C ${clef} \n ${canShowSolution ? solution : indication}`} />
              </div>
            </div>
          </div>
        )}
      </div>
      {ut.isIntervalOrChordExercise(currentTest) && (
        <div className="flex w-full">
          <div className="flex w-full">
            <div className="mb-4 flex w-full gap-2">
              <CustomSwitch
                handleSwitchClick={isChecked => {
                  isNoteInputEnabled.current = isChecked;
                }}
                isNoteInputEnabled={isNoteInputEnabled}
              />
              <div>{t('noteInput')}</div>
            </div>
          </div>
          <div className="flex w-full justify-center font-bold">
            {!!canShowSolution && !!chord && <div>{`${t(chord.type)}, ${t(chord.inversion)}`}</div>}
          </div>
          <div className="flex w-full">
            <div />
          </div>
        </div>
      )}
      <Piano
        keys={keys}
        colors={colors}
        content={content}
        pianoId={pianoId}
        sampler={sampler}
        test={currentTest}
        inputNote={inputNote}
        activeNotes={activeNotes}
        exerciseData={exerciseData}
        updateKeyStyle={updateKeyStyle}
        canShowSolution={canShowSolution}
        hasSamplerLoaded={hasSamplerLoaded}
        updateActiveNotes={updateActiveNotes}
        isNoteInputEnabled={isNoteInputEnabled}
        isExercisePlayingRef={isExercisePlayingRef}
        answerMidiValueSequence={answerMidiValueSequence}
      />
      <div className="flex w-full">
        <div className="w-full">
          {!!sourceUrl && <h5 className="mb-4 ml-[0.1rem]">MIDI</h5>}
          {!!sourceUrl && renderMidiPlayerControls()}
          {!!sourceUrl && !!midiTrackTitle && renderMidiTrackTitle()}
        </div>
        <div className="flex w-full justify-center pb-4">
          {content.tests.length !== 0 && renderEarTrainingControls(currentTest)}
        </div>
        <div className="relative flex w-full flex-col [align-items:end] [padding:1rem_0]">
          {!!isMidiDeviceConnected && renderMidiInputSwitch()}
        </div>
      </div>
    </React.Fragment>
  );
}
