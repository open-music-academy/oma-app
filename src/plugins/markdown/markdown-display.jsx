import React from 'react';
import Markdown from '../../components/markdown.tsx';
import { sectionDisplayProps } from '../../ui/default-prop-types.js';
import { contentWidthClassName } from '../../components/utility-classes.ts';

export default function MarkdownDisplay({ content }) {
  return (
    <Markdown renderAnchors className={`mx-auto my-0 ${contentWidthClassName(content.width)}`}>
      {content.text}
    </Markdown>
  );
}

MarkdownDisplay.propTypes = {
  ...sectionDisplayProps
};
