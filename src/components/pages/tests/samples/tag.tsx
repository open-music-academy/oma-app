import React, { useState } from 'react';
import { Tag } from '../../../tag.tsx';
import { IconTag, IconX } from '../../../icons/icons.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, text } from '../sample.tsx';

const GENRES = ['Baroque', 'Classical', 'Romantic', 'Jazz'];

function CheckableTags() {
  const [checkedGenres, setCheckedGenres] = useState(['Baroque']);
  return GENRES.map(genre => (
    <Tag.CheckableTag
      key={genre}
      checked={checkedGenres.includes(genre)}
      onChange={checked =>
        setCheckedGenres(previous => (checked ? [...previous, genre] : previous.filter(g => g !== genre)))
      }
    >
      {genre}
    </Tag.CheckableTag>
  ));
}

function CheckableTagPreview({ children }: { children: string }) {
  const [checked, setChecked] = useState(false);
  return (
    <Tag.CheckableTag checked={checked} onChange={setChecked}>
      {children}
    </Tag.CheckableTag>
  );
}

export default function TagSample() {
  return (
    <Sample
      title="Tag"
      source="src/components/tag.tsx"
      description="a closable tag hides itself; Tag.CheckableTag is switched on and off"
    >
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Default">
            <Tag>Piano</Tag>
            <Tag>Music theory</Tag>
          </SampleState>
          <SampleState label="Closable">
            <Tag closable>Violin</Tag>
            <Tag closable closeIcon={<IconX aria-label="Remove" />}>
              Cello
            </Tag>
          </SampleState>
          <SampleState label="Close prevented">
            <Tag closable onClose={event => event.preventDefault()}>
              Stays
            </Tag>
          </SampleState>
          <SampleState label="With an icon">
            <Tag>
              <IconTag /> Lesson
            </Tag>
          </SampleState>
          <SampleState label="Checkable">
            <CheckableTags />
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            children: text('Harmony'),
            closable: boolean(true),
            checkable: boolean()
          }}
        >
          {({ children, closable, checkable }) =>
            checkable ? (
              <CheckableTagPreview>{children}</CheckableTagPreview>
            ) : (
              <Tag closable={closable}>{children}</Tag>
            )
          }
        </Playground>
      </SampleSection>
    </Sample>
  );
}
