import * as ut from './custom/utils.ts';
import PianoInfo from './piano-info.tsx';
import { useTranslation } from 'react-i18next';
import { pianoLayout } from './custom/piano.tsx';
import { IconPlus } from '../../components/icons/icons.tsx';
import id from '../../utils/unique-id.ts';
import AbcEditorItem from './custom/abc-editor-item.tsx';
import React, { useState, useRef, useEffect } from 'react';
import cloneDeep from '../../utils/clone-deep.ts';
import { KeyWhite, KeyWhiteWithBlack } from './custom/keys.tsx';
import UrlInput from '../../components/url-input.tsx';
import ItemPanel from '../../components/item-panel.tsx';
import { Slider } from '../../components/slider.tsx';
import { Input } from '../../components/input.tsx';
import { Radio } from '../../components/radio.tsx';
import { Checkbox } from '../../components/checkbox.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Divider } from '../../components/divider.tsx';
import { useService } from '../../components/container-context.js';
import { swapItemsAt, removeItemAt } from '../../utils/array-utils.ts';
import { EXERCISE_TYPES, INTERVAL_NAMES, TRIADS, SEVENTH_CHORDS, INVERSIONS } from './custom/constants.ts';
import { Form, FormItem } from '../../components/form.tsx';
import type { SectionEditorProps } from '../plugin-types.ts';
import type { PianoContent } from './piano-info.tsx';
import type { ChangeEvent, MouseEvent } from 'react';
import type { RadioChangeEvent } from '../../components/radio.tsx';
import type {
  ExerciseType,
  IntervalCheckboxStates,
  IntervalName,
  IntervalQuality,
  InversionName,
  KeyRange,
  PianoTest,
  SeventhChordName,
  TriadName
} from './piano-types.ts';

type CheckedEvent = { target: { checked: boolean } };
type IntervalExerciseType = 'interval' | 'noteSequence';

export default function PianoEditor({ content, onContentChanged }: SectionEditorProps<PianoContent>) {
  const RadioGroup = Radio.Group;
  const RadioButton = Radio.Button;
  const keyRangeSelection = useRef<number[]>([]);
  const abcHasBeenInput = useRef(false);
  const pianoInfo = useService(PianoInfo);
  const { tests, sourceUrl, midiTrackTitle } = content;
  const { t } = useTranslation('benewagner/educandu-plugin-piano');
  const selectorPianoColors = { whiteKey: 'white', blackKey: 'black' };
  const [canRenderSelectorPiano, setCanRenderSelectorPiano] = useState(false);

  const formatter = (value: number) => {
    const tooltips: Record<number, string> = { 1: t('noteB'), 2: 'C', 3: 'D', 4: 'E', 5: 'F', 6: 'G', 0: 'A' };
    return tooltips[value % 7];
  };

  const getCheckboxStateAndNewTests = (event: CheckedEvent): [boolean, PianoTest[]] => {
    const checkedState = event.target.checked;
    const newTests = cloneDeep(tests);
    return [checkedState, newTests];
  };

  const changeContent = (newContentValues: Partial<PianoContent>) => {
    const newContent = { ...content, ...newContentValues };
    onContentChanged(newContent);
  };

  const handleDeleteTest = (index: number) => {
    const newTests = removeItemAt(tests, index);
    changeContent({ tests: newTests });
  };

  const handleMoveTestUp = (index: number) => {
    const newTests = swapItemsAt(tests, index, index - 1);
    changeContent({ tests: newTests });
  };

  const handleMoveTestDown = (index: number) => {
    const newTests = swapItemsAt(tests, index, index + 1);
    changeContent({ tests: newTests });
  };

  const handleDeleteNoteSequence = (testIndex: number, index: number) => {
    const newTests = cloneDeep(tests);
    const newNoteSequences = removeItemAt(tests[testIndex].customNoteSequences, index);
    newTests[testIndex].customNoteSequences = newNoteSequences;
    changeContent({ tests: newTests });
  };

  const handleMoveNoteSequenceUp = (testIndex: number, index: number) => {
    const newTests = cloneDeep(tests);
    const newNoteSequences = swapItemsAt(tests[testIndex].customNoteSequences, index, index - 1);
    newTests[testIndex].customNoteSequences = newNoteSequences;
    changeContent({ tests: newTests });
  };

  const handleMoveNoteSequenceDown = (testIndex: number, index: number) => {
    const newTests = cloneDeep(tests);
    const newNoteSequences = swapItemsAt(tests[testIndex].customNoteSequences, index, index + 1);
    newTests[testIndex].customNoteSequences = newNoteSequences;
    changeContent({ tests: newTests });
  };

  const handleAddTestButtonClick = () => {
    const newTests = cloneDeep(tests);
    newTests.push(pianoInfo.getDefaultTest());
    changeContent({ tests: newTests });
  };

  // `quality`: only the minor or the major interval
  const handleIntervalCheckboxStateChanged = (
    event: CheckedEvent,
    exerciseType: IntervalExerciseType,
    checkboxStates: IntervalCheckboxStates,
    index: number,
    interval: IntervalName | 'all',
    quality?: IntervalQuality
  ) => {
    const [checkedState, newTests] = getCheckboxStateAndNewTests(event);
    const newCheckboxStates = cloneDeep(checkboxStates);

    const updateCheckboxState = (name: IntervalName | 'all') => {
      const state = newCheckboxStates[name];
      if (typeof state === 'boolean') {
        newCheckboxStates[name] = checkedState;
      } else if (quality) {
        state[quality] = checkedState;
      } else {
        state.minor = checkedState;
        state.major = checkedState;
      }
    };

    if (!checkedState) {
      newCheckboxStates.all = false;
    }

    if (interval === 'all') {
      (Object.keys(newCheckboxStates) as (IntervalName | 'all')[]).forEach(updateCheckboxState);
    } else {
      updateCheckboxState(interval);
    }
    newTests[index][`${exerciseType}CheckboxStates`] = newCheckboxStates;
    ut.ensureOneIntervalIsChecked(index, newTests, exerciseType);
    changeContent({ tests: newTests });
  };

  const handleDirectionCheckboxStateChanged = (event: CheckedEvent, direction: 'up' | 'down', index: number) => {
    const [checkedState, newTests] = getCheckboxStateAndNewTests(event);
    const otherDirection = direction === 'up' ? 'down' : 'up';
    newTests[index].directionCheckboxStates[direction] = checkedState;
    if (!checkedState) {
      newTests[index].directionCheckboxStates[otherDirection] = true;
    }
    changeContent({ tests: newTests });
  };

  const handleAllChordOptionsStateChanged = (event: CheckedEvent, index: number) => {
    const [checkedState, newTests] = getCheckboxStateAndNewTests(event);
    const newTest = newTests[index];

    newTest.allChordOptions = checkedState;

    for (const states of [
      newTest.triadCheckboxStates,
      newTest.seventhChordCheckboxStates,
      newTest.inversionCheckboxStates
    ]) {
      Object.assign(states, Object.fromEntries(Object.keys(states).map(key => [key, checkedState])));
    }
    newTest.chordAllowsLargeIntervals = checkedState;

    !checkedState && ut.ensureOneInversionIsChecked(index, newTests);
    !checkedState && ut.ensureOneChordIsChecked(index, newTests);

    changeContent({ tests: newTests });
  };

  const handleTriadCheckboxStateChanged = (event: CheckedEvent, index: number, triad: TriadName) => {
    const [checkedState, newTests] = getCheckboxStateAndNewTests(event);
    newTests[index].triadCheckboxStates[triad] = checkedState;
    if (!checkedState) {
      newTests[index].allChordOptions = checkedState;
      ut.ensureOneChordIsChecked(index, newTests);
    }
    changeContent({ tests: newTests });
  };

  const handleSeventhChordCheckboxStateChanged = (event: CheckedEvent, index: number, chord: SeventhChordName) => {
    const [checkedState, newTests] = getCheckboxStateAndNewTests(event);
    newTests[index].seventhChordCheckboxStates[chord] = checkedState;
    if (!checkedState) {
      newTests[index].allChordOptions = checkedState;
      ut.ensureOneChordIsChecked(index, newTests);
    }
    changeContent({ tests: newTests });
  };

  const handleInversionCheckboxStateChanged = (event: CheckedEvent, index: number, inversion: InversionName) => {
    const [checkedState, newTests] = getCheckboxStateAndNewTests(event);
    newTests[index].inversionCheckboxStates[inversion] = checkedState;
    if (!checkedState) {
      newTests[index].allChordOptions = checkedState;
      ut.ensureOneInversionIsChecked(index, newTests);
    }
    changeContent({ tests: newTests });
  };

  const handleKeyRangeChanged = () => {
    const keyRangeValues = keyRangeSelection.current.sort((a, b) => {
      return a - b;
    });
    const keyRange = {
      first: keyRangeValues[0],
      last: keyRangeValues[keyRangeValues.length - 1]
    };
    setCanRenderSelectorPiano(!canRenderSelectorPiano);
    changeContent({ keyRange });
  };

  const handleWhiteKeysCheckboxStateChanged = (event: CheckedEvent, index: number) => {
    const [checkedState, newTests] = getCheckboxStateAndNewTests(event);
    newTests[index].whiteKeysOnly = checkedState;
    changeContent({ tests: newTests });
  };

  const handleNoteRangeChanged = (range: number[], index: number) => {
    const newTests = cloneDeep(tests);
    const { exerciseType } = tests[index];
    // NoteRange is range of notes provided for ear training exercise. Will be turned into keyRange (part of piano to be rendered) in custom hook useExercise
    // Both noteRange and keyRange define first and last white key index (not midi values) of part of piano to be rendered
    if (exerciseType) {
      newTests[index][`${exerciseType}NoteRange`] = { first: range[0], last: range[1] };
    }
    changeContent({ tests: newTests });
  };

  const handleCustomNoteSequenceNoteRangeChanged = (range: number[], testIndex: number, index: number) => {
    // See handleNoteRangeChanged above
    const newTests = cloneDeep(tests);
    newTests[testIndex].customNoteSequences[index].noteRange = { first: range[0], last: range[1] };
    changeContent({ tests: newTests });
  };

  const updateKeyRangeSelection = (event: MouseEvent<HTMLDivElement>) => {
    const key = event.target as HTMLElement;
    key.toggleAttribute('data-chosen');
    const value = parseInt(key.dataset.index ?? '', 10);
    if (!keyRangeSelection.current.includes(value)) {
      keyRangeSelection.current.push(value);
      return;
    }
    const index = keyRangeSelection.current.indexOf(value);
    keyRangeSelection.current.splice(index, 1);
  };

  const handleSourceUrlChange = (value: string) => {
    changeContent({ sourceUrl: value });
  };

  const handleExerciseTypeValueChanged = (event: RadioChangeEvent<ExerciseType>, index: number) => {
    const value = event.target.value;
    const newTests = cloneDeep(tests);
    newTests[index].exerciseType = value;
    changeContent({ tests: newTests });
  };

  const handleMidiTrackTitleValueChanged = (event: ChangeEvent<HTMLInputElement>) => {
    const { value } = event.target;
    changeContent({ midiTrackTitle: value });
  };

  const handleNumberOfNotesValueChanged = (value: number, index: number) => {
    const newTests = cloneDeep(tests);
    newTests[index].numberOfNotes = value;
    changeContent({ tests: newTests });
  };

  const handleNoteSequenceTypeChanged = (event: RadioChangeEvent<boolean>, index: number) => {
    const { value } = event.target;
    const newTests = cloneDeep(tests);
    newTests[index].isCustomNoteSequence = value;
    changeContent({ tests: newTests });
  };

  const handleAbcCodeChanged = (string: string, testIndex: number, noteSequenceIndex: number) => {
    // A note sequence needs at least one note.
    const abcString = ut.getNumberOfAbcNotes(string) > 0 ? string : 'C';
    const { abcNoteNameSequence, midiNoteNameSequence, midiValueSequence, filteredAbc } = ut.analyseABC(abcString);
    const newCustomNoteSequences = tests[testIndex].customNoteSequences.map((nS, i) =>
      i === noteSequenceIndex
        ? {
            ...nS,
            abc: abcString,
            abcNoteNameSequence,
            midiNoteNameSequence,
            midiValueSequence,
            filteredAbc
          }
        : nS
    );
    const newTests = tests.map((test, i) =>
      i === testIndex ? { ...test, customNoteSequences: newCustomNoteSequences } : test
    );
    abcHasBeenInput.current = true;
    changeContent({ tests: newTests });
  };

  const handleClefTypeChanged = (event: RadioChangeEvent<string>, testIndex: number) => {
    const { value } = event.target;
    const newTests = cloneDeep(tests);
    newTests[testIndex].clef = value;
    changeContent({ tests: newTests });
  };

  const handleCustomNoteSequenceClefTypeChanged = (
    event: RadioChangeEvent<string>,
    testIndex: number,
    noteSequenceIndex: number
  ) => {
    const { value } = event.target;
    const newTests = cloneDeep(tests);
    newTests[testIndex].customNoteSequences[noteSequenceIndex].clef = value;
    changeContent({ tests: newTests });
  };

  const handleAddCustomNoteSequenceButtonClick = (index: number) => {
    const newTests = cloneDeep(tests);
    newTests[index].customNoteSequences.push(pianoInfo.getDefaultCustomNoteSequence());
    changeContent({ tests: newTests });
  };

  const handleLargeIntervalsCheckboxStateChanged = (event: CheckedEvent, index: number) => {
    const [checkedState, newTests] = getCheckboxStateAndNewTests(event);
    const exerciseType = tests[index].exerciseType;
    if (exerciseType) {
      newTests[index][`${exerciseType}AllowsLargeIntervals`] = checkedState;
    }
    if (!checkedState && exerciseType === EXERCISE_TYPES.chord) {
      newTests[index].allChordOptions = checkedState;
    }
    changeContent({ tests: newTests });
  };

  const toggleSelectorPiano = () => {
    setCanRenderSelectorPiano(!canRenderSelectorPiano);
  };

  const renderMidiTrackTitleInput = () => (
    <FormItem label={t('common:title')} columns="editor">
      <Input value={midiTrackTitle} onChange={handleMidiTrackTitleValueChanged} />
    </FormItem>
  );

  const renderSelectorPiano = () => (
    <div className="relative z-2 mx-auto my-0 flex w-full [flex-flow:row_nowrap] justify-center border-collapse">
      <div className="absolute flex flex-col items-center gap-4 rounded-[9px] [border:1px_solid_lightgrey] bg-white p-4">
        <div>{t('keyRangeSelectionText')}</div>
        <div className="flex w-[95vw] justify-center">
          {pianoLayout.map((elem, index) => {
            if (elem[0] === 0 && index < pianoLayout.length - 1) {
              return (
                <KeyWhiteWithBlack
                  updateKeyRangeSelection={updateKeyRangeSelection}
                  key={id.create()}
                  midiValue={elem[1]}
                  index={index}
                  colors={selectorPianoColors}
                />
              );
            }
            return (
              <KeyWhite
                updateKeyRangeSelection={updateKeyRangeSelection}
                key={id.create()}
                midiValue={elem[1]}
                index={index}
                colors={selectorPianoColors}
              />
            );
          })}
        </div>
        <div>
          <Button variant="outline" onClick={handleKeyRangeChanged}>
            {t('common:confirm')}
          </Button>
        </div>
      </div>
    </div>
  );

  const renderKeyRangeSelector = () => (
    <React.Fragment>
      <FormItem label={t('pianoKeyRange')} columns="editor">
        <Button variant="outline" onClick={toggleSelectorPiano}>
          . . .
        </Button>
      </FormItem>
      {!!canRenderSelectorPiano && renderSelectorPiano()}
    </React.Fragment>
  );

  const renderWhiteKeysCheckbox = (index: number) => (
    <Checkbox
      defaultChecked={tests[index].whiteKeysOnly}
      onChange={event => handleWhiteKeysCheckboxStateChanged(event, index)}
    >
      {t('whiteKeysOnly')}
    </Checkbox>
  );

  const renderNoteRangeSelector = (
    testIndex: number,
    noteRange: KeyRange,
    onAfterChange: (range: number[]) => void
  ) => {
    return (
      <FormItem label={t('noteRange')} columns="editor">
        <Slider
          min={0}
          max={51}
          defaultValue={[noteRange.first, noteRange.last]}
          onAfterChange={value => onAfterChange(value as number[])}
          range
          tooltip={{ formatter }}
          marks={{
            2: t('c1'),
            9: t('c2'),
            16: t('c3'),
            23: t('c4'),
            30: t('c5'),
            37: t('c6'),
            44: t('c7'),
            51: t('c8')
          }}
        />
        {ut.isRandomNoteSequenceExercise(tests[testIndex]) && renderWhiteKeysCheckbox(testIndex)}
      </FormItem>
    );
  };

  const renderClefTypeSelector = (clef: string, onChange: (event: RadioChangeEvent<string>) => void) => (
    <FormItem label={t('clef')} columns="editor">
      <RadioGroup value={clef}>
        <RadioButton value="treble" onChange={event => onChange(event as RadioChangeEvent<string>)}>
          {t('trebleClef')}
        </RadioButton>
        <RadioButton value="bass" onChange={event => onChange(event as RadioChangeEvent<string>)}>
          {t('bassClef')}
        </RadioButton>
      </RadioGroup>
    </FormItem>
  );

  const renderIntervalSelector = (
    checkboxStates: IntervalCheckboxStates,
    exerciseType: IntervalExerciseType,
    testIndex: number
  ) => (
    <React.Fragment>
      <FormItem label={t('intervals')} columns="editor">
        <div>
          <Checkbox
            defaultChecked={checkboxStates.all}
            onChange={event =>
              handleIntervalCheckboxStateChanged(event, exerciseType, checkboxStates, testIndex, 'all')
            }
          >
            {t('all')}
          </Checkbox>
        </div>
        {INTERVAL_NAMES.map(interval => {
          const state = checkboxStates[interval];
          return (
            <div key={id.create()}>
              <Checkbox
                defaultChecked={typeof state === 'boolean' ? state : state.minor || state.major}
                className="min-w-24"
                onChange={event =>
                  handleIntervalCheckboxStateChanged(event, exerciseType, checkboxStates, testIndex, interval)
                }
              >
                {t(interval)}
              </Checkbox>
              {typeof state === 'object' && !tests[testIndex].whiteKeysOnly && (
                <React.Fragment>
                  <Checkbox
                    defaultChecked={state.minor}
                    onChange={event =>
                      handleIntervalCheckboxStateChanged(
                        event,
                        exerciseType,
                        checkboxStates,
                        testIndex,
                        interval,
                        'minor'
                      )
                    }
                  >
                    {t('minor')}
                  </Checkbox>
                  <Checkbox
                    defaultChecked={state.major}
                    onChange={event =>
                      handleIntervalCheckboxStateChanged(
                        event,
                        exerciseType,
                        checkboxStates,
                        testIndex,
                        interval,
                        'major'
                      )
                    }
                  >
                    {t('major')}
                  </Checkbox>
                </React.Fragment>
              )}
            </div>
          );
        })}
      </FormItem>
      <FormItem label={t('largeIntervals')} columns="editor">
        <Checkbox
          defaultChecked={tests[testIndex][`${exerciseType}AllowsLargeIntervals`]}
          onChange={event => {
            handleLargeIntervalsCheckboxStateChanged(event, testIndex);
          }}
        >
          {t('intervalsPlusOctave')}
        </Checkbox>
      </FormItem>
      {exerciseType === EXERCISE_TYPES.interval && (
        <FormItem label={t('direction')} columns="editor">
          <Checkbox
            defaultChecked={tests[testIndex].directionCheckboxStates.up}
            onChange={event => handleDirectionCheckboxStateChanged(event, 'up', testIndex)}
          >
            {t('upwards')}
          </Checkbox>
          <Checkbox
            defaultChecked={tests[testIndex].directionCheckboxStates.down}
            onChange={event => handleDirectionCheckboxStateChanged(event, 'down', testIndex)}
          >
            {t('downwards')}
          </Checkbox>
        </FormItem>
      )}
    </React.Fragment>
  );

  const renderChordSelector = (index: number) => (
    <React.Fragment>
      <FormItem label={t('options')} columns="editor">
        <Checkbox
          key={id.create()}
          defaultChecked={tests[index].allChordOptions}
          onChange={event => handleAllChordOptionsStateChanged(event, index)}
        >
          {t('all')}
        </Checkbox>
      </FormItem>
      <FormItem label={t('chords')} columns="editor">
        <div>
          {(Object.keys(TRIADS) as TriadName[]).map(triad => (
            <Checkbox
              key={id.create()}
              defaultChecked={tests[index].triadCheckboxStates[triad]}
              onChange={event => handleTriadCheckboxStateChanged(event, index, triad)}
            >
              {t(triad)}
            </Checkbox>
          ))}
        </div>
      </FormItem>
      <FormItem label={t('seventhChords')} columns="editor">
        {SEVENTH_CHORDS.map(chord => (
          <div key={id.create()}>
            <Checkbox
              defaultChecked={tests[index].seventhChordCheckboxStates[chord]}
              onChange={event => handleSeventhChordCheckboxStateChanged(event, index, chord)}
            >
              {t(chord)}
            </Checkbox>
          </div>
        ))}
      </FormItem>
      <FormItem label={t('inversions')} columns="editor">
        <div>
          {(Object.keys(INVERSIONS) as InversionName[]).map(inversion => (
            <Checkbox
              key={id.create()}
              defaultChecked={tests[index].inversionCheckboxStates[inversion]}
              onChange={event => handleInversionCheckboxStateChanged(event, index, inversion)}
            >
              {t(inversion)}
            </Checkbox>
          ))}
        </div>
      </FormItem>
      <FormItem label={t('largeIntervals')} columns="editor">
        <Checkbox
          defaultChecked={tests[index].chordAllowsLargeIntervals}
          onChange={event => {
            handleLargeIntervalsCheckboxStateChanged(event, index);
          }}
        >
          {t('allowLargeIntervals')}
        </Checkbox>
      </FormItem>
    </React.Fragment>
  );

  const renderNoteSequenceTypeSelector = (index: number) => (
    <FormItem label={t('type')} columns="editor">
      <RadioGroup value={tests[index].isCustomNoteSequence}>
        <RadioButton
          value={false}
          onChange={event => handleNoteSequenceTypeChanged(event as RadioChangeEvent<boolean>, index)}
        >
          {t('random')}
        </RadioButton>
        <RadioButton value onChange={event => handleNoteSequenceTypeChanged(event as RadioChangeEvent<boolean>, index)}>
          {t('predefined')}
        </RadioButton>
      </RadioGroup>
    </FormItem>
  );

  const renderCustomNoteSequencePanels = (testIndex: number) => {
    return tests[testIndex].customNoteSequences.map((noteSequence, index) => (
      <ItemPanel
        index={index}
        key={id.create()}
        itemsCount={tests[testIndex].customNoteSequences.length}
        header={t('noteSequenceNumber', { number: index + 1 })}
        onMoveUp={() => handleMoveNoteSequenceUp(testIndex, index)}
        onMoveDown={() => handleMoveNoteSequenceDown(testIndex, index)}
        onDelete={() => handleDeleteNoteSequence(testIndex, index)}
      >
        {renderNoteRangeSelector(testIndex, noteSequence.noteRange, range =>
          handleCustomNoteSequenceNoteRangeChanged(range, testIndex, index)
        )}
        {renderClefTypeSelector(noteSequence.clef, event =>
          handleCustomNoteSequenceClefTypeChanged(event, testIndex, index)
        )}
        <AbcEditorItem
          noteSequence={noteSequence}
          testIndex={testIndex}
          index={index}
          handleAbcCodeChanged={handleAbcCodeChanged}
        />
      </ItemPanel>
    ));
  };

  const renderNoteSequenceSelector = (numberOfNotes: number, index: number) => {
    return (
      <React.Fragment>
        {!tests[index].isCustomNoteSequence && (
          <FormItem label={t('numberOfNotes')} columns="editor">
            <Slider
              min={3}
              max={10}
              defaultValue={numberOfNotes}
              onAfterChange={value => handleNumberOfNotesValueChanged(value as number, index)}
              dots
              marks={{ 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: '10' }}
            />
          </FormItem>
        )}
        {!tests[index].isCustomNoteSequence
          && renderIntervalSelector(tests[index].noteSequenceCheckboxStates, EXERCISE_TYPES.noteSequence, index)}
        {!!tests[index].isCustomNoteSequence && renderCustomNoteSequencePanels(index)}
        {!!tests[index].isCustomNoteSequence && (
          <Button onClick={() => handleAddCustomNoteSequenceButtonClick(index)}>
            <IconPlus />
            {t('addCustomNoteSequence')}
          </Button>
        )}
      </React.Fragment>
    );
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: carried over from an eslint-disable comment
  useEffect(() => {
    if (!content.colors) {
      return;
    }

    const newContent = cloneDeep(content);
    delete newContent.colors;

    onContentChanged({ ...newContent });
  }, []);

  return (
    <div>
      <Form layout="horizontal" labelAlign="left">
        {renderKeyRangeSelector()}
        <Divider>MIDI</Divider>
        {renderMidiTrackTitleInput()}
        <FormItem columns="editor" label={t('common:url')}>
          <UrlInput value={sourceUrl} onChange={handleSourceUrlChange} />
        </FormItem>
        <Divider plain>{t('earTraining')}</Divider>
        {tests.map((test, index) => (
          <ItemPanel
            index={index}
            key={id.create()}
            // Make it possible to delete first test
            itemsCount={tests.length + 1}
            header={t('testNumber', { number: index + 1 })}
            onMoveUp={handleMoveTestUp}
            onMoveDown={handleMoveTestDown}
            onDelete={handleDeleteTest}
          >
            <FormItem label={t('exerciseType')} columns="editor">
              <RadioGroup
                onChange={(event: RadioChangeEvent<ExerciseType>) => handleExerciseTypeValueChanged(event, index)}
                value={test.exerciseType}
              >
                <RadioButton value={EXERCISE_TYPES.interval}>{t('interval')}</RadioButton>
                <RadioButton value={EXERCISE_TYPES.chord}>{t('chord')}</RadioButton>
                <RadioButton value={EXERCISE_TYPES.noteSequence}>{t('noteSequence')}</RadioButton>
              </RadioGroup>
            </FormItem>
            {ut.isNoteSequenceExercise(test) && renderNoteSequenceTypeSelector(index)}
            {ut.isRandomNoteSequenceExercise(test)
              && renderClefTypeSelector(test.clef, event => handleClefTypeChanged(event, index))}
            {(ut.isIntervalOrChordExercise(test) || ut.isRandomNoteSequenceExercise(test))
              && !!test.exerciseType
              && renderNoteRangeSelector(index, test[`${test.exerciseType}NoteRange`], range =>
                handleNoteRangeChanged(range, index)
              )}
            {ut.isIntervalExercise(test) && renderIntervalSelector(test.intervalCheckboxStates, 'interval', index)}
            {ut.isChordExercise(test) && renderChordSelector(index)}
            {ut.isNoteSequenceExercise(test) && renderNoteSequenceSelector(test.numberOfNotes, index)}
          </ItemPanel>
        ))}
      </Form>

      <Button onClick={handleAddTestButtonClick}>
        <IconPlus />
        {t('earTraining:addTest')}
      </Button>
    </div>
  );
}
