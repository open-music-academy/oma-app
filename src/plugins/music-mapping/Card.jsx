import React, { useState, useRef, useEffect, useCallback } from 'react';
import PropTypes from 'prop-types';
import { Modal } from '../../components/modal.tsx';
import { Popover } from '../../components/popover.tsx';
import { IconArrowsMaximize, IconInfoCircle } from '../../components/icons/icons.tsx';
import { useTranslation } from 'react-i18next';
import Markdown from '../../components/markdown.tsx';
import ClientConfig from '../../bootstrap/client-config.js';
import { useService } from '../../components/container-context.js';
import MediaPlayer from '../../components/media-player/media-player.jsx';
import AbcNotation from '../../components/abc-notation.jsx';
import AbcPlayer from '../../components/abc-player.jsx';
import { MEDIA_SCREEN_MODE } from '../../domain/constants.js';
import { getAccessibleUrl, isInternalSourceType } from '../../utils/source-utils.js';
import { noop } from '../../utils/noop.ts';

function Card({ elem, mediaNumber = null, onClick = noop, isSelected = false }) {
  const { cardType, text, sourceUrl, key, abcCode, playMidi, type, label, copyrightNotice, playbackRange } = elem;
  const { t } = useTranslation('benewagner/educandu-plugin-music-mapping');
  const cardId = `card-${key}`;
  const clientConfig = useService(ClientConfig);
  const [abcRenderResult, setAbcRenderResult] = useState(null);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [isTextOverflowing, setIsTextOverflowing] = useState(false);
  const textWrapperRef = useRef(null);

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
  const accessibleUrl = getAccessibleUrl({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });
  const allowDownload = isInternalSourceType({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });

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

  const contentDescription = getContentDescription();
  const getAriaLabelKey = () => {
    if (isQuestion) {
      return isSelected ? 'ariaQuestionCardSelected' : 'ariaQuestionCard';
    }
    return isSelected ? 'ariaAnswerCardSelected' : 'ariaAnswerCard';
  };
  const ariaLabel = t(getAriaLabelKey(), { content: contentDescription });

  const handleKeyDown = e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick();
    }
  };

  const cardStyle = {
    display: 'flex',
    flexDirection: isQuestion ? 'row' : 'row-reverse',
    border: '1px solid lightgrey',
    cursor: 'pointer',
    width: '400px',
    boxSizing: 'border-box'
  };

  const cardClassName = `MusicMapping-card MusicMapping-card--${type}`;

  const ariaProps = {
    'role': 'button',
    'tabIndex': 0,
    'aria-label': ariaLabel,
    'aria-pressed': isSelected,
    'onKeyDown': handleKeyDown
  };

  const contentStyle = {
    flex: 1,
    padding: '0.8rem',
    display: 'flex',
    flexDirection: 'column'
  };

  const textWrapperStyle = {
    display: '-webkit-box',
    WebkitLineClamp: 7,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden'
  };

  const stopPropagation = e => e.stopPropagation();

  const handleEnlargeClick = e => {
    e.stopPropagation();
    setPreviewVisible(true);
  };

  const renderEnlargeButton = () => (
    <button
      aria-label="Enlarge"
      type="button"
      className="MusicMapping-card-enlargeBtn absolute top-1 right-1 z-5 flex size-7 cursor-pointer items-center justify-center rounded-[4px] bg-[rgba(0,0,0,0.45)] text-[#fff] text-[14px] [border:none] [transition:background-color_0.15s_ease] hovered:bg-[rgba(0,0,0,0.7)]"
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
          <div className="MusicMapping-card-copyrightPopover max-w-[300px] text-[0.85rem]">
            <Markdown inline>{copyrightNotice}</Markdown>
          </div>
        }
        trigger="click"
      >
        <button
          aria-label="Info"
          type="button"
          className="MusicMapping-card-infoBtn absolute bottom-1 right-1 z-5 flex size-7 cursor-pointer items-center justify-center rounded-[4px] bg-[rgba(0,0,0,0.45)] text-[#fff] text-[14px] [border:none] [transition:background-color_0.15s_ease] hovered:bg-[rgba(0,0,0,0.7)]"
          onClick={stopPropagation}
        >
          <IconInfoCircle />
        </button>
      </Popover>
    );
  };

  const renderAudioCard = () => (
    <div id={cardId} className={cardClassName} style={cardStyle} onClick={onClick} {...ariaProps}>
      <div className="MusicMapping-card-content relative" style={contentStyle}>
        <div className="MusicMapping-card-mediaWrapper relative">
          {!!mediaNumber && (
            <div className="MusicMapping-card-mediaPreview mx-auto my-0 flex items-center justify-center rounded-[8px] bg-background-light px-4 py-2 font-semibold text-[1rem] text-foreground">
              Audio {mediaNumber}
            </div>
          )}
          {renderInfoButton()}
        </div>
        <div className="MusicMapping-card-controls" onClick={stopPropagation}>
          {!!accessibleUrl && (
            <MediaPlayer
              sourceUrl={accessibleUrl}
              screenMode={MEDIA_SCREEN_MODE.none}
              playbackRange={playbackRange || [0, 1]}
              allowDownload={allowDownload}
              allowLoop={false}
              allowPlaybackRate={false}
              canDownload={allowDownload}
            />
          )}
        </div>
        {text !== '' ? <p style={{ margin: '0.5rem 0 0 0' }}>{text}</p> : null}
      </div>
      <div className="MusicMapping-clickArea w-10 shrink-0 cursor-pointer rounded-none bg-[#e8e8e8] [transition:background-color_0.15s_ease] hovered:bg-[#ade488]" />
    </div>
  );

  const renderTextCard = () => (
    <div id={cardId} className={cardClassName} style={cardStyle} onClick={onClick} {...ariaProps}>
      <div className="MusicMapping-card-content relative" style={contentStyle}>
        <div className="MusicMapping-card-mediaWrapper relative">
          {text !== '' ? (
            <div ref={textWrapperRef} style={textWrapperStyle}>
              {text}
            </div>
          ) : null}
          {isTextOverflowing ? renderEnlargeButton() : null}
        </div>
      </div>
      <div className="MusicMapping-clickArea w-10 shrink-0 cursor-pointer rounded-none bg-[#e8e8e8] [transition:background-color_0.15s_ease] hovered:bg-[#ade488]" />
      <Modal
        open={previewVisible}
        footer={null}
        onCancel={() => setPreviewVisible(false)}
        centered
        width={600}
        className="MusicMapping-previewModal"
      >
        <div style={{ maxHeight: '85vh', overflow: 'auto', paddingRight: '1.5rem' }}>{text}</div>
      </Modal>
    </div>
  );

  const renderImageCard = () => (
    <div id={cardId} className={cardClassName} style={cardStyle} onClick={onClick} {...ariaProps}>
      <div className="MusicMapping-card-content relative" style={contentStyle}>
        <div className="MusicMapping-card-mediaWrapper relative">
          <img
            src={accessibleUrl}
            alt={text || ''}
            style={{ maxWidth: '100%', maxHeight: '200px', objectFit: 'contain', display: 'block', margin: '0 auto' }}
          />
          {renderEnlargeButton()}
          {renderInfoButton()}
        </div>
        {text !== '' ? <p style={{ margin: '0.5rem 0 0 0' }}>{text}</p> : null}
      </div>
      <div className="MusicMapping-clickArea w-10 shrink-0 cursor-pointer rounded-none bg-[#e8e8e8] [transition:background-color_0.15s_ease] hovered:bg-[#ade488]" />
      <Modal
        open={previewVisible}
        footer={null}
        onCancel={() => setPreviewVisible(false)}
        centered
        width="auto"
        className="MusicMapping-previewModal"
      >
        <img
          src={accessibleUrl}
          alt={text || ''}
          className="MusicMapping-previewModal-image max-h-[85vh] max-w-[85vw] object-contain"
        />
      </Modal>
    </div>
  );

  const renderVideoCard = () => (
    <div
      id={cardId}
      className={`${cardClassName} MusicMapping-card--video`}
      style={cardStyle}
      onClick={onClick}
      {...ariaProps}
    >
      <div className="MusicMapping-card-content relative" style={contentStyle}>
        <div className="MusicMapping-card-mediaWrapper relative" onClick={stopPropagation}>
          {!!accessibleUrl && !previewVisible && (
            <MediaPlayer
              sourceUrl={accessibleUrl}
              screenMode={MEDIA_SCREEN_MODE.video}
              playbackRange={playbackRange || [0, 1]}
              allowDownload={allowDownload}
              allowLoop={false}
              allowPlaybackRate={false}
              allowFullscreen={false}
              canDownload={allowDownload}
            />
          )}
          {renderEnlargeButton()}
          {renderInfoButton()}
        </div>
        {text !== '' ? <p style={{ margin: '0.5rem 0 0 0' }}>{text}</p> : null}
      </div>
      <div className="MusicMapping-clickArea w-10 shrink-0 cursor-pointer rounded-none bg-[#e8e8e8] [transition:background-color_0.15s_ease] hovered:bg-[#ade488]" />
      <Modal
        open={previewVisible}
        footer={null}
        onCancel={() => setPreviewVisible(false)}
        centered
        destroyOnClose
        width="80vw"
        className="MusicMapping-previewModal MusicMapping-previewModal--video"
      >
        {!!accessibleUrl && !!previewVisible && (
          <MediaPlayer
            sourceUrl={accessibleUrl}
            screenMode={MEDIA_SCREEN_MODE.video}
            playbackRange={playbackRange || [0, 1]}
            allowDownload={allowDownload}
            allowLoop={false}
            allowPlaybackRate={false}
            allowFullscreen
            canDownload={allowDownload}
          />
        )}
      </Modal>
    </div>
  );

  const renderAbcCard = () => (
    <div
      id={cardId}
      className={`${cardClassName} MusicMapping-card--abc`}
      style={cardStyle}
      onClick={onClick}
      {...ariaProps}
    >
      <div className="MusicMapping-card-content relative" style={contentStyle}>
        <div onClick={stopPropagation}>
          {!!abcCode && <AbcNotation abcCode={abcCode} onRender={setAbcRenderResult} />}
          {!!playMidi && !!abcRenderResult && (
            <div className="MusicMapping-card-controls" style={{ marginTop: '0.5rem' }} onClick={stopPropagation}>
              <AbcPlayer renderResult={abcRenderResult} />
            </div>
          )}
        </div>
        {text !== '' ? <p style={{ margin: '0.5rem 0 0 0' }}>{text}</p> : null}
      </div>
      <div className="MusicMapping-clickArea w-10 shrink-0 cursor-pointer rounded-none bg-[#e8e8e8] [transition:background-color_0.15s_ease] hovered:bg-[#ade488]" />
    </div>
  );

  return (
    <React.Fragment>
      {cardType === 'text' && renderTextCard()}
      {cardType === 'audio' && renderAudioCard()}
      {cardType === 'image' && renderImageCard()}
      {cardType === 'video' && renderVideoCard()}
      {cardType === 'abc' && renderAbcCard()}
    </React.Fragment>
  );
}

export default Card;

Card.propTypes = {
  elem: PropTypes.object.isRequired,
  mediaNumber: PropTypes.number,
  onClick: PropTypes.func,
  isSelected: PropTypes.bool
};
