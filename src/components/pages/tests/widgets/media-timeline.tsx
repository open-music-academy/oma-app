import React, { useState } from 'react';
import { Button } from '../../../ui/button.tsx';
import { InputNumber } from '../../../input-number.tsx';
import JsTimeline from '../../../media-player/timeline.jsx';
import { Sample } from '../sample.tsx';
import { Toolbar, untyped } from './widget-helpers.tsx';

const Timeline = untyped(JsTimeline);

type Part = { key: string; title: string; startPosition: number };

const createPart = (startPosition: number, key: string): Part => ({ key, title: `Part ${key}`, startPosition });

const sortParts = (parts: Part[]) => [...parts].sort((a, b) => a.startPosition - b.startPosition);

const FIVE_MINUTES = 5 * 60 * 1000;

// The timeline of the media players' parts (interactive media, media analysis), not the Timeline component
export default function MediaTimelineWidget() {
  const [duration, setDuration] = useState(FIVE_MINUTES);
  const [parts, setParts] = useState([createPart(0, '1'), createPart(0.25, '2'), createPart(0.5, '3')]);

  const handlePartAdd = (startPosition: number) => {
    setParts(oldParts =>
      sortParts([...oldParts, createPart(startPosition, `${Math.max(...oldParts.map(part => Number(part.key))) + 1}`)])
    );
  };

  const handlePartDelete = (key: string) => {
    setParts(oldParts => {
      const partIndex = oldParts.findIndex(part => part.key === key);
      const deletedStartPosition = oldParts[partIndex].startPosition;
      const newParts = oldParts.filter(part => part.key !== key);
      // The following part takes over the start of the deleted one
      return sortParts(
        newParts.map((part, index) => (index === partIndex ? { ...part, startPosition: deletedStartPosition } : part))
      );
    });
  };

  const handleStartPositionChange = (key: string, newValue: number) => {
    setParts(oldParts =>
      sortParts(oldParts.map(part => (part.key === key ? { ...part, startPosition: newValue } : part)))
    );
  };

  return (
    <Sample title="Media timeline" source="src/components/media-player/timeline.jsx">
      <Toolbar>
        Duration in milliseconds:
        <InputNumber
          aria-label="Duration"
          min={0}
          step={1000}
          value={duration}
          onChange={newValue => setDuration(newValue ?? 0)}
        />
        <Button variant="outline" onClick={() => setDuration(0)}>
          Unknown
        </Button>
        <Button variant="outline" onClick={() => setDuration(FIVE_MINUTES)}>
          5 minutes
        </Button>
        <Button variant="outline" onClick={() => setDuration(2 * FIVE_MINUTES)}>
          10 minutes
        </Button>
      </Toolbar>
      <Timeline
        durationInMilliseconds={duration}
        parts={parts}
        selectedPartIndex={-1}
        onPartAdd={handlePartAdd}
        onPartDelete={handlePartDelete}
        onStartPositionChange={handleStartPositionChange}
      />
    </Sample>
  );
}
