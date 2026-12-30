// biome-ignore-all lint/suspicious/noConsole: carried over from an eslint-disable comment
import { transposeABC } from 'abc-notation-transposition';

const transpose = (abcNotation: string, transpositionValue: number) => {
  let transposedPlayableABC = null;
  let trInSemitones;
  switch (transpositionValue) {
    case 3:
      trInSemitones = -3;
      break;
    case 2:
      trInSemitones = 2;
      break;
    case 1:
      trInSemitones = 7;
      break;
    case -1:
      trInSemitones = 5;
      break;
    case -2:
      trInSemitones = -2;
      break;
    case -3:
      trInSemitones = 3;
      break;
    default:
      trInSemitones = 0;
      break;
  }
  try {
    transposedPlayableABC = transposeABC(abcNotation, trInSemitones);
  } catch (error) {
    console.log((error as Error).message);
  }
  return transposedPlayableABC ?? abcNotation;
};

const Transposer = {
  getTransposition: (abc: string, transpositionValue: number) => transpose(abc, transpositionValue)
};

export default Transposer;
