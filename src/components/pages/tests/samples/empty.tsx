import React from 'react';
import { Empty } from '../../../empty.tsx';
import { IconInbox } from '../../../icons/icons.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, choice, text } from '../sample.tsx';

// The image area is 100 px high; the icon sizes itself by the font size
const ICON_IMAGE = <IconInbox className="text-[64px] text-foreground-secondary" />;

export default function EmptySample() {
  return (
    <Sample
      title="Empty"
      source="src/components/empty.tsx"
      description="an image above a description, for a list or table without data"
    >
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Default">
            <Empty className="w-full" />
          </SampleState>
          <SampleState label="With a description">
            <Empty className="w-full" description="No lessons yet" />
          </SampleState>
          <SampleState label="Without a description">
            <Empty className="w-full" description={null} />
          </SampleState>
          <SampleState label="Another image (100 px high)">
            <Empty className="w-full" image={ICON_IMAGE} description="No documents" />
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            description: text('No instruments found'),
            image: choice(['simple', 'icon'])
          }}
        >
          {({ description, image }) => (
            <Empty
              description={description || null}
              image={image === 'icon' ? ICON_IMAGE : Empty.PRESENTED_IMAGE_SIMPLE}
            />
          )}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
