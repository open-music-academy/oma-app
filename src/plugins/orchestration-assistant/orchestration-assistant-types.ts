import type { MouseEvent } from 'react';

// An instrument of the table: a preset (its id starts with "oap-default") or an author's own ("custom-…"). `begin` and
// `end` are its range as numbers of notes (1 is C1, 50 is C8 in the names of notes-factory.ts), `before` and `after`
// repeat the note names above and below it, `de` and `en` are its description in Markdown.
export type Instrument = {
  id: string;
  name?: string | null;
  begin: number;
  end: number;
  before?: boolean;
  after?: boolean;
  color?: string | null;
  de?: string | null;
  en?: string | null;
};

// A drawn note; its svg element carries the note's name in data-name
export type NoteProps = {
  className?: string;
  onClick: (event: MouseEvent<SVGSVGElement>) => void;
};
