import React from 'react';
import Markdown from '../../components/markdown.tsx';
import { contentWidthClassName } from '../../components/utility-classes.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { MarkdownContent } from './markdown-info.tsx';

export default function MarkdownDisplay({ content }: SectionDisplayProps<MarkdownContent>) {
  return (
    <Markdown renderAnchors className={`mx-auto my-0 ${contentWidthClassName(content.width)}`}>
      {content.text}
    </Markdown>
  );
}
