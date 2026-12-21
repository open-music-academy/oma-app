import React from 'react';
import { useTranslation } from 'react-i18next';
import FlipbookPageFlip from './flipbook-page-flip.jsx';
import { sectionDisplayProps } from '../../ui/default-prop-types.js';
import { contentWidthClassName } from '../../components/utility-classes.ts';

export default function FlipbookDisplay({ content }) {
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
    <div className="EP_Musikisum_Flipbook_Display overflow-hidden">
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
            audioPlaybackRange={audioPlaybackRange}
            audioWidth={audioWidth}
            audioTimecodes={audioTimecodes}
          />
        ) : (
          <p className="EP_Musikisum_Flipbook_Empty px-0 py-8 text-center text-[#999]">{t('noPages')}</p>
        )}
      </div>
    </div>
  );
}

FlipbookDisplay.propTypes = {
  ...sectionDisplayProps
};
