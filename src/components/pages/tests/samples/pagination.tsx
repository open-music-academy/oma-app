import React, { useState } from 'react';
import { Pagination } from '../../../pagination.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, number } from '../sample.tsx';

function PaginationDemo({
  total,
  pageSize = 10,
  initialPage = 1,
  hideOnSinglePage = false
}: {
  total: number;
  pageSize?: number;
  initialPage?: number;
  hideOnSinglePage?: boolean;
}) {
  const [current, setCurrent] = useState(initialPage);
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="flex flex-col items-start gap-2">
      <Pagination
        current={current}
        pageSize={pageSize}
        total={total}
        hideOnSinglePage={hideOnSinglePage}
        onChange={setCurrent}
      />
      <span className="text-xs text-foreground-secondary">
        Page {current} of {pageCount}
      </span>
    </div>
  );
}

export default function PaginationSample() {
  return (
    <Sample title="Pagination" source="src/components/pagination.tsx">
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Few pages">
            <PaginationDemo total={50} />
          </SampleState>
          <SampleState label="Many pages, in the middle">
            <PaginationDemo total={500} initialPage={25} />
          </SampleState>
          <SampleState label="Many pages, at the start">
            <PaginationDemo total={500} />
          </SampleState>
          <SampleState label="One page">
            <PaginationDemo total={5} />
          </SampleState>
          <SampleState label="One page, hideOnSinglePage">
            <PaginationDemo total={5} hideOnSinglePage />
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            total: number(120, { min: 0, step: 10 }),
            pageSize: number(10, { min: 1, max: 100 }),
            current: number(1, { min: 1 }),
            hideOnSinglePage: boolean()
          }}
        >
          {({ total, pageSize, current, hideOnSinglePage }) => (
            // A changed start page mounts the demo anew; clicking the pages changes them from there
            <PaginationDemo
              key={current}
              total={total}
              pageSize={pageSize}
              initialPage={current}
              hideOnSinglePage={hideOnSinglePage}
            />
          )}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
