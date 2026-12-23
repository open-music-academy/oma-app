import React from 'react';
import { Avatar } from '../../../avatar.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, choice, number } from '../sample.tsx';

// A picture of its own, as a data URL, so that the page loads nothing from outside
const PICTURE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#6b84a8"/>'
    + '<text x="32" y="45" font-size="36" text-anchor="middle" fill="#fff">♪</text></svg>'
)}`;

const SIZES = ['small', 'default', 'large'] as const;

export default function AvatarSample() {
  return (
    <Sample
      title="Avatar"
      source="src/components/avatar.tsx"
      description="a user's picture; without a picture, an empty gray shape"
    >
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Sizes">
            {SIZES.map(size => (
              <Avatar key={size} src={PICTURE} alt={size} size={size} />
            ))}
            <Avatar src={PICTURE} alt="64 px" size={64} />
          </SampleState>
          <SampleState label="Shapes">
            <Avatar src={PICTURE} alt="circle" shape="circle" size="large" />
            <Avatar src={PICTURE} alt="square" shape="square" size="large" />
          </SampleState>
          <SampleState label="Without a picture">
            <Avatar size="large" />
            <Avatar size="large" shape="square" />
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            size: choice([...SIZES, 'pixels']),
            pixels: number(64, { min: 8, max: 200 }),
            shape: choice(['circle', 'square']),
            picture: boolean(true)
          }}
        >
          {({ size, pixels, shape, picture }) => (
            <Avatar
              src={picture ? PICTURE : undefined}
              alt="A user"
              size={size === 'pixels' ? pixels : size}
              shape={shape}
            />
          )}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
