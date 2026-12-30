import { describe, expect, it } from 'vitest';
import { analyseABC } from './utils.ts';

describe('analyseABC', () => {
  it('splits the notes and converts them', () => {
    expect(analyseABC("C ^F _b c'")).toEqual({
      abcNoteNameSequence: ['C', '^F', '_b', "c'"],
      midiNoteNameSequence: ['C4', 'Gb4', 'Bb5', 'C6'],
      midiValueSequence: [60, 66, 82, 84],
      filteredAbc: "C^F_bc'"
    });
  });

  it('ignores invalid characters between notes', () => {
    expect(analyseABC('hCxD').abcNoteNameSequence).toEqual(['C', 'D']);
  });

  it.each(['', 'h', '123', "'", ',', '^', '_'])('finds no notes in "%s"', string => {
    expect(analyseABC(string)).toEqual({
      abcNoteNameSequence: [],
      midiNoteNameSequence: [],
      midiValueSequence: [],
      filteredAbc: expect.any(String)
    });
  });
});
