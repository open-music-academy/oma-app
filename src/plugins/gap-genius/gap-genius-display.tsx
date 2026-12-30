import React from 'react';
import Updater from './update-validation.ts';
import FootnoteText from './components/footnote-text.tsx';
import GapGameText from './components/gap-game-text.tsx';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { GapGeniusContent } from './gap-genius-info.tsx';

export default function GapGeniusDisplay({ content }: SectionDisplayProps<GapGeniusContent>) {
  const updatedContent = Updater.sanitizeContent(content);
  return content.footnotes ? <FootnoteText content={updatedContent} /> : <GapGameText content={updatedContent} />;
}
