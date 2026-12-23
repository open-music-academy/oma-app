import React from 'react';
import JsDocumentRating from '../../../document-rating.jsx';
import { untyped } from './widget-helpers.tsx';
import { Playground, Sample, boolean, number } from '../sample.tsx';

const DocumentRating = untyped(JsDocumentRating);

export default function DocumentRatingWidget() {
  return (
    <Sample title="DocumentRating" source="src/components/document-rating.jsx">
      <Playground
        controls={{
          value: number(3.7, { min: 0, max: 5, step: 0.1 }),
          noValue: boolean(),
          totalCount: number(15, { min: 0, step: 1 }),
          oneLine: boolean(),
          small: boolean()
        }}
      >
        {({ value, noValue, totalCount, oneLine, small }) => (
          <DocumentRating value={noValue ? null : value} totalCount={totalCount} oneLine={oneLine} small={small} />
        )}
      </Playground>
    </Sample>
  );
}
