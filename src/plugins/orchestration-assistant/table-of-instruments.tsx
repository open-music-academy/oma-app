import { cn } from 'cn';
import Clefs from './notes/clefs.tsx';
import notesFactory from './notes-factory.ts';
import React, { useState } from 'react';
import type { MouseEvent } from 'react';
import OrchestrationUtilities from './orchestration-utilities.tsx';
import InstrumentTemplate from './components/instrument-template.tsx';
import type { Instrument } from './orchestration-assistant-types.ts';

type TableOfInstrumentsProps = {
  // The first and the last note shown (1 to 50)
  from: number;
  to: number;
  selection: Instrument[];
};

const ROW_CLASS_NAME = 'grid w-full max-w-full grid-flow-row gap-0 whitespace-nowrap';
const NOTE_CELL_CLASS_NAME = 'm-0 flex h-full max-w-full min-w-0 items-stretch justify-center overflow-hidden p-0';

// The notes as column heads and below them a beam for the range of each instrument. A click on a note shows the
// description of its octave, a click on a beam the description of the instrument.
export default function TableOfInstruments({ from, to, selection }: TableOfInstrumentsProps) {
  const noteArr = notesFactory(from, to);

  const columnCount = noteArr.length + 1; // +1 for clef column
  const gridStyle = { gridTemplateColumns: `repeat(${columnCount}, 1fr)` };

  // The name of the note clicked last (its letter and octave, for example c4)
  const [selectedNote, setSelectedNote] = useState<string | null>(null);

  const handleNoteClick = (event: MouseEvent<SVGSVGElement>) => {
    setSelectedNote(event.currentTarget.getAttribute('data-name'));
  };

  const renderToneNames = () => (
    <div
      className="m-0 grid w-full auto-cols-auto grid-flow-col gap-0 text-center text-(--oma-text-secondary-dark)"
      style={gridStyle}
    >
      <div className="mb-3">&nbsp;</div>
      {OrchestrationUtilities.getToneNames(from, to).map((tn, index) => (
        <div key={index}>{tn}</div>
      ))}
    </div>
  );

  return (
    <React.Fragment>
      {/* create line of notes */}
      <div className={ROW_CLASS_NAME} style={gridStyle}>
        <div className={NOTE_CELL_CLASS_NAME}>
          <Clefs />
        </div>
        {noteArr.map((NoteComponent, index) => (
          <div key={`note-component-${index}`} className={NOTE_CELL_CLASS_NAME}>
            <NoteComponent
              className={cn(
                selectedNote === OrchestrationUtilities.getNoteName(from + index) && 'bg-(--oma-banner-orange)'
              )}
              onClick={handleNoteClick}
            />
          </div>
        ))}
      </div>
      {/* create octave marker  */}
      <div className="mt-3 grid w-full max-w-full gap-0" style={gridStyle}>
        {selectedNote ? (
          <div
            className="h-1 bg-(--oma-primary)"
            style={{ gridColumn: OrchestrationUtilities.getOctaveLineFractions(selectedNote, from, to) }}
          />
        ) : null}
      </div>
      {/* create octave info container */}
      {selectedNote ? (
        <div className="relative mt-4 rounded-[6px] border border-[#bfbfbf] p-1.5 leading-[normal]">
          <button
            type="button"
            aria-label="Close"
            className="absolute top-[0.5rem] right-[0.5rem] z-999 h-[25px] w-[25px] cursor-pointer border border-(--oma-banner-red-border) bg-(--oma-banner-red) p-0 text-center [font-family:inherit] text-[1.2rem] leading-[normal] text-white"
            onClick={() => setSelectedNote(null)}
          >
            x
          </button>
          {OrchestrationUtilities.getInfo(selectedNote, selectedNote[1])}
        </div>
      ) : null}
      {/* create instruments and tone names  */}
      <div className="relative w-full">
        {renderToneNames()}
        {selection.map((instrument, index) =>
          OrchestrationUtilities.rangeTestforVisibility(from, to, instrument.begin, instrument.end) ? (
            <React.Fragment key={index}>
              {instrument.before ? renderToneNames() : null}
              <div className={ROW_CLASS_NAME} style={gridStyle}>
                <InstrumentTemplate from={from} to={to} instrument={instrument} row={index} />
              </div>
              {instrument.after ? renderToneNames() : null}
            </React.Fragment>
          ) : null
        )}
      </div>
    </React.Fragment>
  );
}
