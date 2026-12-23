import React from 'react';
import { Divider } from '../../../divider.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, choice, text } from '../sample.tsx';

const ORIENTATIONS = ['center', 'left', 'right'] as const;

export default function DividerSample() {
  return (
    <Sample title="Divider" source="src/components/divider.tsx">
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Line">
            <div className="w-full">
              <span>Prelude</span>
              <Divider />
              <span>Fugue</span>
            </div>
          </SampleState>
          {ORIENTATIONS.map(orientation => (
            <SampleState key={orientation} label={`Title, ${orientation}`}>
              <div className="w-full">
                <Divider orientation={orientation}>Movement</Divider>
              </div>
            </SampleState>
          ))}
          <SampleState label="Plain title">
            <div className="w-full">
              <Divider plain>Movement</Divider>
            </div>
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            children: text('Second movement'),
            orientation: choice(ORIENTATIONS),
            plain: boolean()
          }}
        >
          {({ children, orientation, plain }) => (
            <div className="w-full">
              <span>Allegro</span>
              <Divider orientation={orientation} plain={plain}>
                {children || undefined}
              </Divider>
              <span>Adagio</span>
            </div>
          )}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
