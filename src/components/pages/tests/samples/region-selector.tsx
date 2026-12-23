import React, { useState } from 'react';
import RegionSelector from '../../../region-selector.tsx';
import type { Region } from '../../../region-selector.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, number } from '../sample.tsx';

const CENTER: Region = { x: 25, y: 25, width: 50, height: 50 };
const NO_REGION: Region = { x: 0, y: 0, width: 0, height: 0 };
const IMAGE_SOURCE = '/images/oma-amb-hero-logo.png';

// The values are percentages of the content, with decimals while dragging
const describe = ({ x, y, width, height }: Region) =>
  JSON.stringify({ x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) });

// The playground starts a new one with the region of its controls when one of them changes (key)
function ControlledRegionSelector({ initialRegion, image = false }: { initialRegion: Region; image?: boolean }) {
  const [region, setRegion] = useState(initialRegion);
  return (
    <div className="flex flex-col gap-2">
      <RegionSelector region={region} onChange={setRegion}>
        {image ? (
          <img src={IMAGE_SOURCE} alt="OMA logo" className="block w-64" />
        ) : (
          <div className="flex h-40 w-64 items-center justify-center bg-linear-to-br from-sky-100 to-indigo-300 text-foreground-secondary">
            Drag here
          </div>
        )}
      </RegionSelector>
      <span className="text-xs text-foreground-secondary">Value: {describe(region)}</span>
    </div>
  );
}

export default function RegionSelectorSample() {
  return (
    <Sample
      title="RegionSelector"
      source="src/components/region-selector.tsx"
      description="draws, moves and resizes a rectangle on its content (the image editor's clip effect)"
    >
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="With a region">
            <ControlledRegionSelector initialRegion={CENTER} />
          </SampleState>
          <SampleState label="Without a region (drag to draw one)">
            <ControlledRegionSelector initialRegion={NO_REGION} />
          </SampleState>
          <SampleState label="On an image">
            <ControlledRegionSelector initialRegion={CENTER} image />
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            x: number(10, { min: 0, max: 100 }),
            y: number(20, { min: 0, max: 100 }),
            width: number(40, { min: 0, max: 100 }),
            height: number(30, { min: 0, max: 100 })
          }}
        >
          {region => <ControlledRegionSelector key={JSON.stringify(region)} initialRegion={region} />}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
