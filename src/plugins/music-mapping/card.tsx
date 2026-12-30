import { cn } from 'cn';
import { useTranslation } from 'react-i18next';
import { Modal } from '../../components/modal.tsx';
import { noop } from '../../utils/noop.ts';
import Markdown from '../../components/markdown.tsx';
import { Popover } from '../../components/popover.tsx';
import AbcPlayer from '../../components/abc-player.tsx';
import ClientConfig from '../../bootstrap/client-config.ts';
import AbcNotation from '../../components/abc-notation.tsx';
import { MEDIA_SCREEN_MODE } from '../../domain/constants.ts';
import { useService } from '../../components/container-context.js';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { ComponentProps, KeyboardEvent, MouseEvent, ReactNode } from 'react';
import MediaPlayer from '../../components/media-player/media-player.tsx';
import type { MusicMappingElement } from './music-mapping-info.tsx';
import { getAccessibleUrl, isInternalSourceType } from '../../utils/source-utils.ts';
import { IconArrowsMaximize, IconInfoCircle } from '../../components/icons/icons.tsx';

// A question or answer: a text, image, audio, video or ABC card with an area at the inner edge from which the arrows
// start. Where the device can hover, the buttons on the media and the player controls appear while the mouse is over
// them, the controls as an extension of the card; on touch devices they are always there, in the normal flow.

type CardProps = {
  elem: MusicMappingElement;
  mediaNumber?: number | null;
  onClick?: () => void;
  isSelected?: boolean;
};

type AbcRenderResult = Parameters<NonNullable<ComponentProps<typeof AbcNotation>['onRender']>>[0];

const PREVIEW_BODY_STYLE = { display: 'flex', alignItems: 'center', justifyContent: 'center' };

const mediaButtonClassName =
  'absolute right-1 z-5 flex size-7 cursor-pointer items-center justify-center rounded-[4px] bg-[rgba(0,0,0,0.45)] text-[#fff] text-[14px] [border:none] [transition:background-color_0.15s_ease] hovered:bg-[rgba(0,0,0,0.7)] can-hover:invisible can-hover:opacity-0 can-hover:[transition:opacity_0.15s_ease,visibility_0.15s_ease,background-color_0.15s_ease] group-hover/media:visible group-hover/media:opacity-100';

const controlsClassName =
  'can-hover:pointer-events-none can-hover:invisible can-hover:absolute can-hover:z-10 can-hover:rounded-b-[8px] can-hover:border can-hover:border-t-0 can-hover:border-[lightgrey] can-hover:bg-white can-hover:opacity-0 can-hover:[transition:opacity_0.15s_ease,visibility_0.15s_ease] group-hover/content:pointer-events-auto group-hover/content:visible group-hover/content:opacity-100';

const cardControlsClassName = `${controlsClassName} can-hover:-inset-x-px can-hover:px-[0.8rem] can-hover:py-[0.5rem] can-hover:[box-shadow:0_4px_6px_rgba(0,0,0,0.1)]`;

const stopPropagation = (event: MouseEvent) => event.stopPropagation();

function Card({ elem, mediaNumber = null, onClick = noop, isSelected = false }: CardProps) {
  const { cardType, text, sourceUrl, key, abcCode, playMidi, type, label, copyrightNotice, playbackRange } = elem;
  const { t } = useTranslation('benewagner/educandu-plugin-music-mapping');
  const { cdnRootUrl } = useService(ClientConfig) as { cdnRootUrl: string };
  const [abcRenderResult, setAbcRenderResult] = useState<AbcRenderResult | null>(null);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [isTextOverflowing, setIsTextOverflowing] = useState(false);
  const textWrapperRef = useRef<HTMLDivElement>(null);

  const checkTextOverflow = useCallback(() => {
    const el = textWrapperRef.current;
    if (el) {
      setIsTextOverflowing(el.scrollHeight > el.clientHeight);
    }
  }, []);

  useEffect(() => {
    checkTextOverflow();
    window.addEventListener('resize', checkTextOverflow);
    return () => window.removeEventListener('resize', checkTextOverflow);
  }, [checkTextOverflow, text]);

  // Convert CDN URLs to accessible URLs
  const accessibleUrl = getAccessibleUrl({ url: sourceUrl, cdnRootUrl });
  const allowDownload = isInternalSourceType({ url: sourceUrl, cdnRootUrl });

  const isQuestion = type === 'question';

  // Determine content description for ARIA label
  const getContentDescription = () => {
    if (text) {
      return text;
    }
    if (label) {
      return label;
    }
    if (cardType === 'audio' && mediaNumber) {
      return `Audio ${mediaNumber}`;
    }
    if (cardType === 'video' && mediaNumber) {
      return `Video ${mediaNumber}`;
    }
    if (cardType === 'abc' && abcCode) {
      return 'ABC Notation';
    }
    if (cardType === 'image') {
      return 'Image';
    }
    return '';
  };

  const getAriaLabelKey = () => {
    if (isQuestion) {
      return isSelected ? 'ariaQuestionCardSelected' : 'ariaQuestionCard';
    }
    return isSelected ? 'ariaAnswerCardSelected' : 'ariaAnswerCard';
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onClick();
    }
  };

  const handleEnlargeClick = (event: MouseEvent) => {
    event.stopPropagation();
    setPreviewVisible(true);
  };

  const handlePreviewClose = () => setPreviewVisible(false);

  const renderCard = (cardContent: ReactNode, preview: ReactNode = null) => (
    <div
      id={`card-${key}`}
      className={cn(
        'relative box-border flex w-[400px] cursor-pointer rounded-[8px] [border:1px_solid_lightgrey]',
        // No round corners at the inner edge, where the click area is
        isQuestion ? 'flex-row rounded-r-none' : 'flex-row-reverse rounded-l-none',
        isSelected && '[box-shadow:0_0_5px_rgba(0,0,0,0.5)]',
        // The controls continue the card
        (cardType === 'abc' || cardType === 'video') && 'can-hover:has-[[data-card-content]:hover]:rounded-b-none'
      )}
      onClick={onClick}
      role="button"
      tabIndex={0}
      aria-label={t(getAriaLabelKey(), { content: getContentDescription() })}
      aria-pressed={isSelected}
      onKeyDown={handleKeyDown}
    >
      <div data-card-content className="group/content relative flex flex-1 flex-col p-[0.8rem]">
        {cardContent}
      </div>
      <div
        className={cn(
          'w-10 shrink-0 cursor-pointer rounded-none bg-[#e8e8e8] [transition:background-color_0.15s_ease] hovered:bg-[#ade488]',
          isSelected && 'bg-[#ade488]'
        )}
      />
      {preview}
    </div>
  );

  const renderEnlargeButton = () => (
    <button
      aria-label="Enlarge"
      type="button"
      className={cn(mediaButtonClassName, 'top-1')}
      onClick={handleEnlargeClick}
    >
      <IconArrowsMaximize />
    </button>
  );

  const renderInfoButton = () => {
    if (!copyrightNotice) {
      return null;
    }
    return (
      <Popover
        content={
          <div className="max-w-[300px] text-[0.85rem]">
            <Markdown inline>{copyrightNotice}</Markdown>
          </div>
        }
        trigger="click"
      >
        <button
          aria-label="Info"
          type="button"
          className={cn(mediaButtonClassName, 'bottom-1')}
          onClick={stopPropagation}
        >
          <IconInfoCircle />
        </button>
      </Popover>
    );
  };

  const renderCaption = () => (text !== '' ? <p style={{ margin: '0.5rem 0 0 0' }}>{text}</p> : null);

  const playerProps = {
    sourceUrl: accessibleUrl,
    playbackRange: playbackRange || [0, 1],
    allowDownload,
    allowLoop: false,
    allowPlaybackRate: false
  };

  const renderAudioCard = () =>
    renderCard(
      <>
        <div className="group/media relative">
          {!!mediaNumber && (
            <div className="mx-auto my-0 flex items-center justify-center rounded-[8px] bg-background-light px-4 py-2 font-semibold text-[1rem] text-foreground">
              Audio {mediaNumber}
            </div>
          )}
          {renderInfoButton()}
        </div>
        <div className={cn(cardControlsClassName, 'can-hover:top-[calc(100%-8px)]')} onClick={stopPropagation}>
          {!!accessibleUrl && <MediaPlayer {...playerProps} screenMode={MEDIA_SCREEN_MODE.none} />}
        </div>
        {renderCaption()}
      </>
    );

  const renderTextCard = () =>
    renderCard(
      <div className="group/media relative">
        {text !== '' ? (
          <div ref={textWrapperRef} className="line-clamp-7">
            {text}
          </div>
        ) : null}
        {isTextOverflowing ? renderEnlargeButton() : null}
      </div>,
      <Modal
        open={previewVisible}
        footer={null}
        onCancel={handlePreviewClose}
        centered
        width={600}
        className="max-w-[90vw]"
        styles={{ body: PREVIEW_BODY_STYLE }}
      >
        <div style={{ maxHeight: '85vh', overflow: 'auto', paddingRight: '1.5rem' }}>{text}</div>
      </Modal>
    );

  const renderImageCard = () =>
    renderCard(
      <>
        <div className="group/media relative">
          <img
            src={accessibleUrl}
            alt={text || ''}
            style={{ maxWidth: '100%', maxHeight: '200px', objectFit: 'contain', display: 'block', margin: '0 auto' }}
          />
          {renderEnlargeButton()}
          {renderInfoButton()}
        </div>
        {renderCaption()}
      </>,
      <Modal
        open={previewVisible}
        footer={null}
        onCancel={handlePreviewClose}
        centered
        width="auto"
        className="max-w-[90vw]"
        styles={{ body: PREVIEW_BODY_STYLE }}
      >
        <img src={accessibleUrl} alt={text || ''} className="max-h-[85vh] max-w-[85vw] object-contain" />
      </Modal>
    );

  const renderVideoCard = () =>
    renderCard(
      <>
        <div className="group/media relative" onClick={stopPropagation}>
          {!!accessibleUrl && !previewVisible && (
            <MediaPlayer
              {...playerProps}
              screenMode={MEDIA_SCREEN_MODE.video}
              allowFullscreen={false}
              underPlayerContentClassName={cn(
                controlsClassName,
                'can-hover:inset-x-[calc(-0.8rem-1px)] can-hover:top-[calc(100%-8px)] can-hover:p-[0.8rem]'
              )}
            />
          )}
          {renderEnlargeButton()}
          {renderInfoButton()}
        </div>
        {renderCaption()}
      </>,
      <Modal
        open={previewVisible}
        footer={null}
        onCancel={handlePreviewClose}
        centered
        destroyOnClose
        width="80vw"
        className="max-w-[90vw]"
        styles={{ body: { ...PREVIEW_BODY_STYLE, height: '80vh' } }}
      >
        {!!accessibleUrl && !!previewVisible && (
          <MediaPlayer
            {...playerProps}
            screenMode={MEDIA_SCREEN_MODE.video}
            allowFullscreen
            className="flex size-full flex-col"
          />
        )}
      </Modal>
    );

  const renderAbcCard = () =>
    renderCard(
      <>
        <div onClick={stopPropagation}>
          {!!abcCode && <AbcNotation abcCode={abcCode} onRender={setAbcRenderResult} />}
          {!!playMidi && !!abcRenderResult && (
            <div
              className={cn(cardControlsClassName, 'mt-[0.5rem] can-hover:top-[calc(100%-14px)]')}
              onClick={stopPropagation}
            >
              <AbcPlayer renderResult={abcRenderResult} />
            </div>
          )}
        </div>
        {renderCaption()}
      </>
    );

  switch (cardType) {
    case 'text':
      return renderTextCard();
    case 'audio':
      return renderAudioCard();
    case 'image':
      return renderImageCard();
    case 'video':
      return renderVideoCard();
    case 'abc':
      return renderAbcCard();
    default:
      return null;
  }
}

export default Card;
