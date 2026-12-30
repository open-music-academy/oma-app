import React from 'react';
import { useTranslation } from 'react-i18next';
import FlipbookPageFlip from './flipbook-page-flip.tsx';
import { contentWidthClassName } from '../../components/utility-classes.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { FlipbookContent } from './flipbook-info.tsx';
import type { MediaRange } from '../../components/media-player/media-range-selector.tsx';

export default function FlipbookDisplay({ content }: SectionDisplayProps<FlipbookContent>) {
  const { t } = useTranslation('musikisum/educandu-plugin-flipbook');
  const {
    pages = [],
    width,
    height = 550,
    showCover = false,
    coverTitle = '',
    coverSubtitle = '',
    coverEdition = '',
    audioUrl = '',
    audioPlaybackRange = [0, 1],
    audioWidth = 100,
    audioTimecodes = []
  } = content;

  return (
    <div className="overflow-hidden print:overflow-visible">
      <div className={`mx-auto my-0 ${contentWidthClassName(width)}`}>
        {pages.length || showCover ? (
          <FlipbookPageFlip
            pages={pages}
            height={height}
            showCover={showCover}
            coverTitle={coverTitle}
            coverSubtitle={coverSubtitle}
            coverEdition={coverEdition}
            audioUrl={audioUrl}
            audioPlaybackRange={audioPlaybackRange as MediaRange}
            audioWidth={audioWidth}
            audioTimecodes={audioTimecodes}
          />
        ) : (
          <p className="px-0 py-8 text-center text-[#999]">{t('noPages')}</p>
        )}
      </div>
    </div>
  );
}
