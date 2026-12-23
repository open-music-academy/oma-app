import React from 'react';
import { List } from '../../../list.tsx';
import { Button } from '../../../ui/button.tsx';
import { TrashIcon } from '../../../icons/icons.tsx';
import {
  Playground,
  Sample,
  SampleSection,
  SampleState,
  SampleStates,
  boolean,
  choice,
  number,
  text
} from '../sample.tsx';

const LESSONS = [
  'Reading notes',
  'Intervals',
  'Major scales',
  'Minor scales',
  'Triads',
  'Cadences',
  'Modulation',
  'Counterpoint'
];

const NO_LESSONS: string[] = [];

function renderLesson(lesson: string) {
  return <List.Item key={lesson}>{lesson}</List.Item>;
}

function renderLessonWithAction(lesson: string) {
  return (
    <List.Item key={lesson}>
      <span>{lesson}</span>
      <Button size="icon-sm" variant="ghost" aria-label="Delete">
        <TrashIcon />
      </Button>
    </List.Item>
  );
}

export default function ListSample() {
  return (
    <Sample
      title="List"
      source="src/components/list.tsx"
      description="items from dataSource, rendered by renderItem as List.Item"
    >
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Default">
            <List className="w-full" dataSource={LESSONS.slice(0, 3)} renderItem={renderLesson} />
          </SampleState>
          <SampleState label="With a header">
            <List className="w-full" header="Lessons" dataSource={LESSONS.slice(0, 3)} renderItem={renderLesson} />
          </SampleState>
          <SampleState label="Small, with a header">
            <List
              className="w-full"
              size="small"
              header="Lessons"
              dataSource={LESSONS.slice(0, 3)}
              renderItem={renderLesson}
            />
          </SampleState>
          <SampleState label="With an action (content spread)">
            <List className="w-full" dataSource={LESSONS.slice(0, 3)} renderItem={renderLessonWithAction} />
          </SampleState>
          <SampleState label="No items (header only)">
            <List className="w-full" header="Lessons" dataSource={NO_LESSONS} renderItem={renderLesson} />
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            items: number(4, { min: 0, max: LESSONS.length }),
            header: text('Lessons'),
            size: choice(['default', 'small']),
            action: boolean()
          }}
        >
          {({ items, header, size, action }) => (
            <List
              className="w-full"
              dataSource={LESSONS.slice(0, items)}
              renderItem={action ? renderLessonWithAction : renderLesson}
              header={header || undefined}
              size={size}
            />
          )}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
