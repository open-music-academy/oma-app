import React from 'react';
import { Descriptions } from '../../../descriptions.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, choice, number } from '../sample.tsx';

function courseItems() {
  return [
    <Descriptions.Item key="title" label="Title">
      Introduction to counterpoint
    </Descriptions.Item>,
    <Descriptions.Item key="language" label="Language">
      English
    </Descriptions.Item>,
    <Descriptions.Item key="level" label="Level">
      Beginner
    </Descriptions.Item>,
    <Descriptions.Item key="instrument" label="Instrument">
      Piano
    </Descriptions.Item>,
    <Descriptions.Item key="lessons" label="Lessons">
      12
    </Descriptions.Item>
  ];
}

export default function DescriptionsSample() {
  return (
    <Sample
      title="Descriptions"
      source="src/components/descriptions.tsx"
      description="labeled values in a table; the number of columns can depend on the window's width"
    >
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Bordered, small, 1 column">
            <Descriptions className="w-full" bordered size="small" column={1}>
              {courseItems()}
            </Descriptions>
          </SampleState>
          <SampleState label="Bordered, default size, 1 column">
            <Descriptions className="w-full" bordered column={1}>
              {courseItems().slice(0, 3)}
            </Descriptions>
          </SampleState>
          <SampleState label="Not bordered, 1 column">
            <Descriptions className="w-full" column={1}>
              {courseItems().slice(0, 3)}
            </Descriptions>
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Columns per breakpoint">
        <Descriptions bordered size="small" column={{ xs: 1, md: 2, xl: 3 }}>
          {courseItems()}
        </Descriptions>
        <p className="mt-2 text-xs text-foreground-secondary">
          column=&#123;&#123; xs: 1, md: 2, xl: 3 &#125;&#125;: resize the window to change the number of columns
        </p>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            column: number(2, { min: 1, max: 5 }),
            bordered: boolean(true),
            size: choice(['small', 'default'])
          }}
        >
          {({ column, bordered, size }) => (
            <Descriptions className="w-full" column={column} bordered={bordered} size={size}>
              {courseItems()}
            </Descriptions>
          )}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
