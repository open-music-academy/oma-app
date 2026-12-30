import React from 'react';
import { EXERCISE_TYPES } from './constants.ts';
import type { MouseEvent } from 'react';
import type { ExerciseType, KeyColors } from '../piano-types.ts';

// The keys of the keyboard. The piano finds them through data-midi-value and sets their background color directly;
// data-default-color is the color it goes back to. In the editor's keyboard, data-chosen marks a chosen key.

type KeyProps = {
  colors: Pick<KeyColors, 'whiteKey' | 'blackKey'> & Partial<KeyColors>;
  midiValue: number;
  // The index of the white key, for the selection in the editor
  index?: number;
  exerciseType?: ExerciseType | '';
  midiValueSequence?: number[];
  answerMidiValueSequence?: number[];
  canShowSolution?: boolean;
  updateKeyRangeSelection?: (event: MouseEvent<HTMLDivElement>) => void;
};

const keyClassName = 'box-border cursor-pointer select-none rounded-b-[0.2rem] data-chosen:bg-[#82E2FF]';
const whiteKeyClassName = `${keyClassName} relative aspect-[1/3] w-full max-w-[42px] bg-white [border:1px_solid_#383838] [box-shadow:4px_4px_7px_rgba(0,0,0,0.3)]`;
const blackKeyClassName = `${keyClassName} absolute -top-px right-[-28%] z-1 h-[60%] w-[52%] border-2 border-t border-[#383838] bg-[#383838]`;

function getStyle(
  keyMidiValue: number,
  { midiValueSequence, colors, answerMidiValueSequence = [], exerciseType, canShowSolution }: KeyProps
) {
  if (!midiValueSequence) {
    return undefined;
  }

  const indicationMidiValue = midiValueSequence[0];
  const isIndicationKey = keyMidiValue === indicationMidiValue;

  // In noteSequence mode, except for indication key, keys don't need to be styled on render because of abcNotation
  if (exerciseType === EXERCISE_TYPES.noteSequence) {
    if (isIndicationKey) {
      return { backgroundColor: colors.activeKey };
    }
    return undefined;
  }

  const style: { backgroundColor?: string } = {};
  const isSolutionKey = midiValueSequence.includes(keyMidiValue);
  const isAnswerKey = answerMidiValueSequence.includes(keyMidiValue);

  if (isSolutionKey && canShowSolution) {
    style.backgroundColor = colors.correct;
  }
  if (isAnswerKey && !canShowSolution) {
    style.backgroundColor = colors.answer;
  }
  if (isAnswerKey && !isSolutionKey && canShowSolution) {
    style.backgroundColor = colors.wrong;
  }
  if (isIndicationKey) {
    style.backgroundColor = colors.activeKey;
    if (exerciseType === EXERCISE_TYPES.interval && midiValueSequence[0] === midiValueSequence[1] && canShowSolution) {
      style.backgroundColor = colors.correct;
    }
  }

  return style;
}

export function KeyWhite(props: KeyProps) {
  const { index, colors, midiValue, updateKeyRangeSelection } = props;
  return (
    <div
      className={whiteKeyClassName}
      onClick={updateKeyRangeSelection}
      data-midi-value={midiValue}
      data-default-color={colors.whiteKey}
      data-index={index}
      style={getStyle(midiValue, props)}
    />
  );
}

export function KeyWhiteWithBlack(props: KeyProps) {
  const { index, colors, midiValue, updateKeyRangeSelection } = props;
  return (
    <div
      className={whiteKeyClassName}
      onClick={updateKeyRangeSelection}
      data-midi-value={midiValue}
      data-default-color={colors.whiteKey}
      data-index={index}
      style={getStyle(midiValue, props)}
    >
      <div
        className={blackKeyClassName}
        data-midi-value={midiValue + 1}
        data-default-color={colors.blackKey}
        data-black-key
        style={getStyle(midiValue + 1, props)}
      />
    </div>
  );
}
