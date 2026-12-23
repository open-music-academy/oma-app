import React from 'react';
import type { ReactNode } from 'react';
import { Splitter } from '../../../splitter.tsx';
import { Playground, Sample, SampleSection, SampleState, SampleStates, boolean, number } from '../sample.tsx';

const PANEL_NAMES = ['Score', 'Recording', 'Notes'];

function PanelContent({ children }: { children: ReactNode }) {
  return <div className="flex h-full items-center justify-center bg-background-light p-2">{children}</div>;
}

// The splitter fills its parent, so the parent gives it a height
function Frame({ children }: { children: ReactNode }) {
  return <div className="h-32 w-full rounded-md border border-border">{children}</div>;
}

export default function SplitterSample() {
  return (
    <Sample title="Splitter" source="src/components/splitter.tsx" description="drag the bar between two panels">
      <SampleSection title="States">
        <SampleStates>
          <SampleState label="Two panels">
            <Frame>
              <Splitter>
                <Splitter.Panel>
                  <PanelContent>Score</PanelContent>
                </Splitter.Panel>
                <Splitter.Panel>
                  <PanelContent>Notes</PanelContent>
                </Splitter.Panel>
              </Splitter>
            </Frame>
          </SampleState>
          <SampleState label="Default size and minimum">
            <Frame>
              <Splitter>
                <Splitter.Panel defaultSize="30%" min="20%">
                  <PanelContent>30 %, min 20 %</PanelContent>
                </Splitter.Panel>
                <Splitter.Panel min={60}>
                  <PanelContent>min 60 px</PanelContent>
                </Splitter.Panel>
              </Splitter>
            </Frame>
          </SampleState>
          <SampleState label="Three panels">
            <Frame>
              <Splitter>
                {PANEL_NAMES.map(name => (
                  <Splitter.Panel key={name}>
                    <PanelContent>{name}</PanelContent>
                  </Splitter.Panel>
                ))}
              </Splitter>
            </Frame>
          </SampleState>
          <SampleState label="Not resizable">
            <Frame>
              <Splitter>
                <Splitter.Panel defaultSize="40%" resizable={false}>
                  <PanelContent>Fixed</PanelContent>
                </Splitter.Panel>
                <Splitter.Panel>
                  <PanelContent>Notes</PanelContent>
                </Splitter.Panel>
              </Splitter>
            </Frame>
          </SampleState>
        </SampleStates>
      </SampleSection>
      <SampleSection title="Playground">
        <Playground
          controls={{
            panels: number(2, { min: 2, max: 3 }),
            defaultSize: number(40, { min: 10, max: 90, step: 5 }),
            min: number(15, { min: 0, max: 50, step: 5 }),
            resizable: boolean(true)
          }}
        >
          {({ panels, defaultSize, min, resizable }) => (
            <div className="h-48 w-full rounded-md border border-border">
              {/* The sizes are read when the splitter mounts, so a change of them mounts it anew */}
              <Splitter key={`${panels}-${defaultSize}`}>
                {PANEL_NAMES.slice(0, panels).map((name, index) => (
                  <Splitter.Panel
                    key={name}
                    defaultSize={index === 0 ? `${defaultSize}%` : undefined}
                    min={`${min}%`}
                    resizable={index === 0 ? resizable : undefined}
                  >
                    <PanelContent>
                      {name}
                      {index === 0 ? ` (${defaultSize} %)` : ''}
                    </PanelContent>
                  </Splitter.Panel>
                ))}
              </Splitter>
            </div>
          )}
        </Playground>
      </SampleSection>
    </Sample>
  );
}
