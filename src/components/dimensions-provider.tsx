import React from 'react';
import type { ReactNode } from 'react';
import useDimensionsNs from 'react-cool-dimensions';

// CommonJS: Node gives the module object, esbuild the function
const useDimensions = (useDimensionsNs as unknown as { default?: typeof useDimensionsNs }).default || useDimensionsNs;

type DimensionsProviderProps = {
  children: (dimensions: { containerWidth: number; containerHeight: number }) => ReactNode;
};

export default function DimensionsProvider({ children }: DimensionsProviderProps) {
  const { observe, width, height } = useDimensions();
  return (
    <div style={{ height: '100%' }} ref={observe}>
      {children({ containerWidth: width, containerHeight: height })}
    </div>
  );
}
