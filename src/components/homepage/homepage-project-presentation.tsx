import type { ReactNode } from 'react';
import React, { useState } from 'react';
import { Button } from '../ui/button.tsx';
import Markdown from '../markdown.tsx';
import routes from '../../utils/routes.ts';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../locale-context.tsx';
import { useService } from '../container-context.ts';
import { useSettings } from '../settings-context.ts';
import LazyMediaPlayer from '../media-player/lazy-media-player.tsx';
import ClientConfig from '../../bootstrap/client-config.ts';
import PdfIcon from '../icons/homepage-features/pdf-icon.tsx';
import TextIcon from '../icons/homepage-features/text-icon.tsx';
import RoomIcon from '../icons/homepage-features/room-icon.tsx';
import { getAccessibleUrl } from '../../utils/source-utils.ts';
import MediaIcon from '../icons/homepage-features/media-icon.tsx';
import ImageIcon from '../icons/homepage-features/image-icon.tsx';
import NotationIcon from '../icons/homepage-features/notation-icon.tsx';
import AnalysisIcon from '../icons/homepage-features/analysis-icon.tsx';
import MultitrackIcon from '../icons/homepage-features/multitrack-icon.tsx';
import EarTrainingIcon from '../icons/homepage-features/ear-training-icon.tsx';
import GamificationIcon from '../icons/homepage-features/gamification-icon.tsx';

type HomepageProjectPresentationProps = {
  logo: ReactNode;
};

function HomepageProjectPresentation({ logo }: HomepageProjectPresentationProps) {
  const settings = useSettings();
  const { uiLanguage } = useLocale();
  const clientConfig = useService(ClientConfig);
  const { t } = useTranslation('homepageProjectPresentation');
  const [isPosterShown, setIsPosterShown] = useState(true);

  const homepageSettings = settings?.homepagePresentation?.[uiLanguage];
  const aboutDocumentUrl =
    homepageSettings?.aboutDocumentId && routes.getDocUrl({ id: homepageSettings.aboutDocumentId });
  const videoSourceUrl =
    homepageSettings?.videoSourceUrl
    && getAccessibleUrl({ url: homepageSettings.videoSourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });
  const videoPosterImageUrl =
    homepageSettings?.posterImageSourceUrl
    && getAccessibleUrl({ url: homepageSettings.posterImageSourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });

  const handleLearnMoreClick = () => {
    window.location.href = aboutDocumentUrl!;
  };

  const features = [
    { icon: <MediaIcon />, label: t('mediaFeature') },
    { icon: <EarTrainingIcon />, label: t('earTrainingFeature') },
    { icon: <MultitrackIcon />, label: t('multitrackFeature') },
    { icon: <PdfIcon />, label: t('pdfFeature') },
    { icon: <AnalysisIcon />, label: t('analysisFeature') },
    { icon: <TextIcon />, label: t('textFeature') },
    { icon: <ImageIcon />, label: t('imageFeature') },
    { icon: <RoomIcon />, label: t('roomFeature') },
    { icon: <NotationIcon />, label: t('notationFeature') },
    { icon: <GamificationIcon />, label: t('gamificationnFeature') }
  ];

  const renderFeature = (feature: { icon: ReactNode; label: string }, index: number) => {
    return (
      <div className="grid grid-flow-col items-center gap-content" key={index}>
        <div className="text-[length:calc(2*var(--oma-font-size))]">{feature.icon}</div>
        <div className="line-clamp-3">{feature.label}</div>
      </div>
    );
  };

  return (
    <div className="HomepageProjectPresentation">
      {!!videoSourceUrl && (
        <div className="flex aspect-[16/9] items-center justify-center bg-[url('/images/homepage-video-icons.svg')] bg-contain bg-no-repeat">
          {/* The poster is shown until the player is loaded and has faded in its own */}
          <div
            className="relative w-[60%] rounded-[15px] border-[14px] border-primary phone:border-[7px]"
            onAnimationEnd={() => setIsPosterShown(false)}
          >
            {!!isPosterShown && !!videoPosterImageUrl && (
              <div
                className="absolute inset-0 bg-cover bg-center"
                style={{ backgroundImage: `url(${videoPosterImageUrl})` }}
              />
            )}
            <LazyMediaPlayer
              placeholder={<div className="aspect-[16/9]" />}
              renderControls={() => null}
              renderProgressBar={() => null}
              sourceUrl={videoSourceUrl}
              posterImageUrl={videoPosterImageUrl}
            />
          </div>
        </div>
      )}
      <div className="grid grid-flow-row place-items-center gap-[50px]">
        {logo}

        <div className="max-w-narrow text-center leading-[160%]">
          <Markdown>{t('descriptionMarkdown')}</Markdown>
        </div>

        <div className="grid grid-cols-[1fr_1fr] justify-items-start gap-5">{features.map(renderFeature)}</div>

        {!!aboutDocumentUrl && (
          <Button variant="outline" size="lg" onClick={handleLearnMoreClick}>
            {t('learnMore')}
          </Button>
        )}
      </div>
    </div>
  );
}

export default HomepageProjectPresentation;
