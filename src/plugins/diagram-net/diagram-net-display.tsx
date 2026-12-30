import React from 'react';
import { contentWidthClassName } from '../../components/utility-classes.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { DiagramNetContent } from './diagram-net-info.tsx';

function DiagramNetDisplay({ content }: SectionDisplayProps<DiagramNetContent>) {
  const { image, width } = content;
  return (
    <div>
      {!!image && <img className={`mx-auto my-0 block max-w-full ${contentWidthClassName(width)}`} src={image} />}
    </div>
  );
}

export default DiagramNetDisplay;
