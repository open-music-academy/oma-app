import React from 'react';
import One from './octaves/one.tsx';
import Two from './octaves/two.tsx';
import Four from './octaves/four.tsx';
import Five from './octaves/five.tsx';
import Gross from './octaves/great.tsx';
import Klein from './octaves/small.tsx';
import Three from './octaves/three.tsx';
import Contra from './octaves/contra.tsx';
// biome-ignore lint/suspicious/noShadowRestrictedNames: kept as accepted by ESLint
import Error from './octaves/error-info.tsx';

const getOctaveComponent = (toneName: string, toneIndex: string) => {
  const octaveDescriptions = [
    <Error key="error" />,
    <Contra key="tn1" toneName={toneName} />,
    <Gross key="tn2" toneName={toneName} />,
    <Klein key="tn3" toneName={toneName} />,
    <One key="tn4" toneName={toneName} />,
    <Two key="tn5" toneName={toneName} />,
    <Three key="tn6" toneName={toneName} />,
    <Four key="tn7" toneName={toneName} />,
    <Five key="tn8" toneName={toneName} />
  ];
  const tiNum = Number(toneIndex);
  let ti = 0;
  if (tiNum > 0 && tiNum < octaveDescriptions.length) {
    ti = tiNum;
  }
  return octaveDescriptions[ti];
};

// The names of the notes in notes-factory.ts, in the same order
const noteNames = [
  'c1',
  'd1',
  'e1',
  'f1',
  'g1',
  'a1',
  'h1',
  'c2',
  'd2',
  'e2',
  'f2',
  'g2',
  'a2',
  'h2',
  'c3',
  'd3',
  'e3',
  'f3',
  'g3',
  'a3',
  'h3',
  'c4',
  'd4',
  'e4',
  'f4',
  'g4',
  'a4',
  'h4',
  'c5',
  'd5',
  'e5',
  'f5',
  'g5',
  'a5',
  'h5',
  'c6',
  'd6',
  'e6',
  'f6',
  'g6',
  'a6',
  'h6',
  'c7',
  'd7',
  'e7',
  'f7',
  'g7',
  'a7',
  'h7',
  'c8'
];

const getOctaveLineFractions = (toneName: string, from: number, to: number) => {
  const octave = toneName.slice(-1);
  const noteArr = noteNames.slice(from - 1, to);

  const octaveTones = noteArr.map((name, index) => ({ name, index })).filter(n => n.name.endsWith(octave));
  const startCol = octaveTones[0].index + 2; // + 2 because Clef component and 0 based index
  const endCol = octaveTones[octaveTones.length - 1].index + 3; // + 1 for end, + 2 for offset
  return `${startCol}/${endCol}`;
};

const calculateGridColumnsForInstruments = (begin: number, end: number, from: number, to: number) => {
  // No display if invalid data
  if (end < from || begin > to) {
    return [0, 0];
  }
  // set begin and end, if grid values change
  let head = begin - from + 1;
  if (from > begin) {
    head = 1;
  }
  let tail = end - from + 1;
  if (to < end) {
    tail = to;
  }
  return [head + 1, tail + 2];
};

const getToneNames = (from: number, to: number) => {
  const toneNames = [
    'c',
    'd',
    'e',
    'f',
    'g',
    'a',
    'h',
    'c',
    'd',
    'e',
    'f',
    'g',
    'a',
    'h',
    'c',
    'd',
    'e',
    'f',
    'g',
    'a',
    'h',
    'c',
    'd',
    'e',
    'f',
    'g',
    'a',
    'h',
    'c',
    'd',
    'e',
    'f',
    'g',
    'a',
    'h',
    'c',
    'd',
    'e',
    'f',
    'g',
    'a',
    'h',
    'c',
    'd',
    'e',
    'f',
    'g',
    'a',
    'h',
    'c'
  ];
  return toneNames.slice(from - 1, to);
};

const tipFormatterList = [
  'C,',
  'D,',
  'E,',
  'F,',
  'G,',
  'A,',
  'H,',
  'C',
  'D',
  'E',
  'F',
  'G',
  'A',
  'H',
  'c',
  'd',
  'e',
  'f',
  'g',
  'a',
  'h',
  'c1',
  'd1',
  'e1',
  'f1',
  'g1',
  'a1',
  'h1',
  'c2',
  'd2',
  'e2',
  'f2',
  'g2',
  'a2',
  'h2',
  'c3',
  'd3',
  'e3',
  'f3',
  'g3',
  'a3',
  'h3',
  'c4',
  'd4',
  'e4',
  'f4',
  'g4',
  'a4',
  'h4',
  'c5'
];

const rangeTestforVisibility = (from: number, to: number, begin: number, end: number) => {
  return to >= begin && end >= from;
};

const OrchestrationUtilities = {
  // `noteNumber` counts from 1
  getNoteName: (noteNumber: number) => noteNames[noteNumber - 1],
  getToneNames,
  tipFormatterList,
  getOctaveLineFractions,
  rangeTestforVisibility,
  calculateGridColumnsForInstruments,
  getInfo: (toneName: string, toneIndex: string) => getOctaveComponent(toneName, toneIndex)
};

export default OrchestrationUtilities;
