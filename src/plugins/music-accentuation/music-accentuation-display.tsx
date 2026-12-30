import React from 'react';
import { BEHAVIOR } from './constants.ts';
import Markdown from '../../components/markdown.tsx';
import Collapsible from '../../components/collapsible.tsx';
import MusicAccentuationIconRenderer from './music-accentuation-icon-renderer.tsx';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { MusicAccentuationContent } from './music-accentuation-info.tsx';

export default function MusicAccentuationDisplay({ content }: SectionDisplayProps<MusicAccentuationContent>) {
  const { title, icon, colorScheme, behavior, width } = content;

  return (
    <Collapsible
      width={width}
      title={title ? <Markdown inline>{title}</Markdown> : null}
      isCollapsible={behavior !== BEHAVIOR.static}
      isCollapsed={behavior === BEHAVIOR.expandable}
      icon={<MusicAccentuationIconRenderer icon={icon} />}
      color={colorScheme}
    >
      <Markdown>{content.text}</Markdown>
    </Collapsible>
  );
}
