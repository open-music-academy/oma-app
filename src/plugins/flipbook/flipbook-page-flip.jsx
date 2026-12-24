import abcjs from 'abcjs';
import PropTypes from 'prop-types';
import PageFlipModule from 'page-flip';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import ClientConfig from '../../bootstrap/client-config.js';
import { MEDIA_SCREEN_MODE } from '../../domain/constants.js';
import { useService } from '../../components/container-context.js';
import { getAccessibleUrl } from '../../utils/source-utils.js';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import MediaPlayer from '../../components/media-player/media-player.jsx';

const ABC_OPTIONS = { paddingtop: 0, paddingbottom: 10, paddingright: 0, paddingleft: 0, responsive: 'resize' };

const { PageFlip } = PageFlipModule;

const MIN_PAGES = 4;
const PORTRAIT_THRESHOLD = 600;
const CONTENT_SCALE_REF = 500;

function createPadPage(index) {
  return { key: `__pad_${index}`, type: 'image', image: '', text: '' };
}

const DEFAULT_FLIPBOOK_PAGE_FLIP_AUDIO_PLAYBACK_RANGE = [0, 1];
const DEFAULT_FLIPBOOK_PAGE_FLIP_AUDIO_TIMECODES = [];

export default function FlipbookPageFlip({
  pages,
  height = 550,
  showCover = false,
  coverTitle = '',
  coverSubtitle = '',
  coverEdition = '',
  audioUrl = '',
  audioPlaybackRange = DEFAULT_FLIPBOOK_PAGE_FLIP_AUDIO_PLAYBACK_RANGE,
  audioWidth = 100,
  audioTimecodes = DEFAULT_FLIPBOOK_PAGE_FLIP_AUDIO_TIMECODES,
  disablePortrait = false
}) {
  const wrapperRef = useRef(null);
  const containerRef = useRef(null);
  const printContainerRef = useRef(null);
  const pageFlipRef = useRef(null);
  const currentPageRef = useRef(0);
  const isPlayingRef = useRef(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [autoFlip, setAutoFlip] = useState(true);
  const [isSinglePage, setIsSinglePage] = useState(
    () => !disablePortrait && typeof window !== 'undefined' && window.innerWidth < PORTRAIT_THRESHOLD
  );
  const clientConfig = useService(ClientConfig);
  const gfm = useService(GithubFlavoredMarkdown);
  const { t } = useTranslation('musikisum/educandu-plugin-flipbook');

  const handlePrint = useCallback(() => {
    const wrapper = wrapperRef.current;
    if (wrapper) {
      wrapper.classList.add('EP_Musikisum_Flipbook_IsPrinting');
      const cleanup = () => {
        wrapper.classList.remove('EP_Musikisum_Flipbook_IsPrinting');
        window.removeEventListener('afterprint', cleanup);
      };
      window.addEventListener('afterprint', cleanup);
    }
    window.print();
  }, []);

  const pagesKey = [
    pages
      .map(
        p => `${p.key}:${p.type}:${p.image}:${p.text}:${p.markdown ?? ''}:${p.imagePosition ?? ''}:${p.imageSize ?? ''}`
      )
      .join('|'),
    String(showCover),
    coverTitle,
    coverSubtitle,
    coverEdition
  ].join('||');

  useEffect(() => {
    currentPageRef.current = currentPage;
  }, [currentPage]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    if (disablePortrait) {
      return () => {};
    }
    const container = containerRef.current;
    if (!container) {
      return () => {};
    }

    const updateContentScale = w => {
      if (w > 0 && wrapperRef.current) {
        const pageWidth = w < PORTRAIT_THRESHOLD ? w : w / 2;
        const scale = Math.min(1, pageWidth / CONTENT_SCALE_REF);
        wrapperRef.current.style.setProperty('--ep-flipbook-content-scale', String(scale));
      }
    };

    updateContentScale(container.offsetWidth);

    const observer = new ResizeObserver(entries => {
      const w = entries[0]?.contentRect.width ?? 0;
      setIsSinglePage(w > 0 && w < PORTRAIT_THRESHOLD);
      updateContentScale(w);
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [disablePortrait]);

  const handleProgress = useCallback(
    progressMs => {
      if (!isPlayingRef.current || !autoFlip || !audioTimecodes?.length) {
        return;
      }
      const progressSecs = progressMs / 1000;
      const coverOffset = showCover ? 2 : 0;
      let targetContentPage = 0;
      for (let i = 0; i < audioTimecodes.length; i += 1) {
        if (audioTimecodes[i] !== null && progressSecs >= audioTimecodes[i]) {
          targetContentPage = i;
        }
      }
      const targetFlipPage = targetContentPage + coverOffset;
      if (targetFlipPage !== currentPageRef.current) {
        currentPageRef.current = targetFlipPage;
        pageFlipRef.current?.flip(targetFlipPage);
      }
    },
    [audioTimecodes, showCover, autoFlip]
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: carried over from an eslint-disable comment
  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return () => {};
    }

    const coverCount = showCover ? 2 : 0;
    const minContentPages = Math.max(0, MIN_PAGES - coverCount);
    const paddedPages =
      pages.length >= minContentPages
        ? pages
        : [...pages, ...Array.from({ length: minContentPages - pages.length }, (_, i) => createPadPage(i))];

    container.innerHTML = '';
    const bookEl = document.createElement('div');
    container.appendChild(bookEl);

    const buildFrontCoverEl = () => {
      const el = document.createElement('div');
      el.className = 'EP_Musikisum_Flipbook_Page EP_Musikisum_Flipbook_Cover EP_Musikisum_Flipbook_Cover--front';
      el.dataset.density = 'hard';

      const contentEl = document.createElement('div');
      contentEl.className = 'EP_Musikisum_Flipbook_CoverContent';

      if (coverTitle) {
        const titleEl = document.createElement('div');
        titleEl.className = 'EP_Musikisum_Flipbook_CoverTitle';
        titleEl.innerHTML = gfm.render(coverTitle, { cdnRootUrl: clientConfig.cdnRootUrl });
        contentEl.appendChild(titleEl);
      }

      if (coverSubtitle) {
        const subtitleEl = document.createElement('div');
        subtitleEl.className = 'EP_Musikisum_Flipbook_CoverSubtitle Markdown overflow-x-hidden [word-break:break-word]';
        subtitleEl.innerHTML = gfm.render(coverSubtitle, { cdnRootUrl: clientConfig.cdnRootUrl, renderMedia: true });
        contentEl.appendChild(subtitleEl);
      }

      if (coverEdition) {
        const editionEl = document.createElement('div');
        editionEl.className = 'EP_Musikisum_Flipbook_CoverEdition';
        editionEl.textContent = coverEdition;
        contentEl.appendChild(editionEl);
      }

      el.appendChild(contentEl);
      return el;
    };

    const buildBackCoverEl = () => {
      const el = document.createElement('div');
      el.className = 'EP_Musikisum_Flipbook_Page EP_Musikisum_Flipbook_Cover EP_Musikisum_Flipbook_Cover--back';
      el.dataset.density = 'hard';

      const contentEl = document.createElement('div');
      contentEl.className = 'EP_Musikisum_Flipbook_CoverContent';

      const omaEl = document.createElement('div');
      omaEl.className = 'EP_Musikisum_Flipbook_CoverOma';
      omaEl.textContent = 'openmusic.academy';
      contentEl.appendChild(omaEl);

      el.appendChild(contentEl);
      return el;
    };

    if (showCover) {
      bookEl.appendChild(buildFrontCoverEl());
    }

    const abcRenderQueue = [];

    paddedPages.forEach(page => {
      const el = document.createElement('div');
      el.className = 'EP_Musikisum_Flipbook_Page';
      if (page.type === 'text' || page.type === 'image+text' || page.type === 'abc') {
        el.style.background = '#f9f6ee';
      }

      if (page.type === 'image' && page.image) {
        const img = document.createElement('img');
        img.src = getAccessibleUrl({ url: page.image, cdnRootUrl: clientConfig.cdnRootUrl });
        img.alt = '';
        el.appendChild(img);
      }

      if (page.type === 'text' && page.text) {
        const textEl = document.createElement('div');
        textEl.className = 'EP_Musikisum_Flipbook_PageText Markdown overflow-x-hidden [word-break:break-word]';
        textEl.innerHTML = gfm.render(page.text, { cdnRootUrl: clientConfig.cdnRootUrl, renderMedia: true });
        el.appendChild(textEl);
      }

      if (page.type === 'image+text') {
        const imagePosition = page.imagePosition ?? 'none';
        const imageSize = page.imageSize ?? 100;
        const isFloat = imagePosition === 'left' || imagePosition === 'right';

        const layoutEl = document.createElement('div');
        layoutEl.className = `EP_Musikisum_Flipbook_PageImageText${isFloat ? '' : ' EP_Musikisum_Flipbook_PageImageText--column'}`;

        const makeImg = () => {
          if (!page.image) {
            return null;
          }
          const img = document.createElement('img');
          img.src = getAccessibleUrl({ url: page.image, cdnRootUrl: clientConfig.cdnRootUrl });
          img.alt = '';
          img.style.width = `${imageSize}%`;
          if (isFloat) {
            img.style.float = imagePosition;
            img.style.marginRight = imagePosition === 'left' ? '20px' : '0';
            img.style.marginLeft = imagePosition === 'right' ? '20px' : '0';
            img.style.marginBottom = '16px';
          } else {
            img.style.display = 'block';
            img.style.margin = '0 auto';
          }
          return img;
        };

        const appendText = text => {
          if (text.trim()) {
            if (isFloat) {
              const temp = document.createElement('div');
              temp.innerHTML = gfm.render(text, { cdnRootUrl: clientConfig.cdnRootUrl, renderMedia: true });
              while (temp.firstChild) {
                layoutEl.appendChild(temp.firstChild);
              }
            } else {
              const textEl = document.createElement('div');
              textEl.className =
                'EP_Musikisum_Flipbook_PageImageTextContent Markdown overflow-x-hidden [word-break:break-word]';
              textEl.innerHTML = gfm.render(text, { cdnRootUrl: clientConfig.cdnRootUrl, renderMedia: true });
              layoutEl.appendChild(textEl);
            }
          }
        };

        const markdownText = page.text ?? '';
        const parts = markdownText.split('@IMG');

        if (parts.length > 1) {
          appendText(parts[0]);
          const img = makeImg();
          if (img) {
            layoutEl.appendChild(img);
          }
          appendText(parts[1]);
        } else {
          const img = makeImg();
          if (img) {
            layoutEl.appendChild(img);
          }
          appendText(markdownText);
        }

        if (isFloat) {
          const clearEl = document.createElement('div');
          clearEl.style.clear = 'both';
          layoutEl.appendChild(clearEl);
        }

        el.appendChild(layoutEl);
      }

      if (page.type === 'abc') {
        const layoutEl = document.createElement('div');
        layoutEl.className = 'EP_Musikisum_Flipbook_PageAbcLayout';

        const notationEl = document.createElement('div');
        notationEl.className = 'EP_Musikisum_Flipbook_PageAbcNotation';
        notationEl.style.background = '#f9f6ee';

        const markdownText = page.markdown ?? '';
        const parts = markdownText.split('@ABC');

        const makeTextEl = text => {
          const div = document.createElement('div');
          div.className = 'EP_Musikisum_Flipbook_PageAbcText Markdown overflow-x-hidden [word-break:break-word]';
          div.innerHTML = gfm.render(text, { cdnRootUrl: clientConfig.cdnRootUrl, renderMedia: true });
          return div;
        };

        if (parts.length > 1) {
          if (parts[0].trim()) {
            layoutEl.appendChild(makeTextEl(parts[0]));
          }
          layoutEl.appendChild(notationEl);
          if (parts[1].trim()) {
            layoutEl.appendChild(makeTextEl(parts[1]));
          }
        } else {
          layoutEl.appendChild(notationEl);
          if (markdownText.trim()) {
            layoutEl.appendChild(makeTextEl(markdownText));
          }
        }

        el.appendChild(layoutEl);

        if (page.text) {
          abcRenderQueue.push({ el: notationEl, code: page.text });
        }
      }

      bookEl.appendChild(el);
    });

    if (showCover) {
      bookEl.appendChild(buildBackCoverEl());
    }

    abcRenderQueue.forEach(({ el, code }) => abcjs.renderAbc(el, code, ABC_OPTIONS));

    const printContainer = printContainerRef.current;
    if (printContainer) {
      printContainer.innerHTML = '';
      bookEl.querySelectorAll('.EP_Musikisum_Flipbook_Page').forEach(pageEl => {
        printContainer.appendChild(pageEl.cloneNode(true));
      });
    }

    setTotalPages(coverCount + paddedPages.length);

    const containerWidth = container.offsetWidth;
    const singlePageMode = !disablePortrait && containerWidth > 0 && containerWidth < PORTRAIT_THRESHOLD;

    let pageFlip;
    try {
      pageFlip = new PageFlip(bookEl, {
        width: 400,
        height: height ?? 550,
        size: 'stretch',
        minWidth: singlePageMode ? Math.ceil(containerWidth / 2) + 1 : 100,
        maxWidth: 1000,
        usePortrait: true,
        showCover: !!showCover,
        mobileScrollSupport: true
      });
      pageFlip.loadFromHTML(bookEl.querySelectorAll('.EP_Musikisum_Flipbook_Page'));
      pageFlip.on('flip', e => setCurrentPage(e.data));
      pageFlipRef.current = pageFlip;
    } catch (err) {
      // biome-ignore lint/suspicious/noConsole: carried over from an eslint-disable comment
      console.error('[FlipbookPageFlip] page-flip initialization failed:', err);
      return () => {
        pageFlipRef.current = null;
        if (printContainer) {
          printContainer.innerHTML = '';
        }
      };
    }

    return () => {
      pageFlip.destroy();
      pageFlipRef.current = null;
      setCurrentPage(0);
      setTotalPages(0);
      if (printContainer) {
        printContainer.innerHTML = '';
      }
    };
  }, [pagesKey, height, clientConfig, gfm, isSinglePage]);

  return (
    <div ref={wrapperRef} className="EP_Musikisum_Flipbook_Container">
      <div className="EP_Musikisum_Flipbook_BookArea relative">
        <div ref={containerRef} className="EP_Musikisum_Flipbook_Book" />
        {!!isPlaying && !!autoFlip && (
          <div className="EP_Musikisum_Flipbook_PlayingOverlay absolute inset-0 z-10 cursor-default" />
        )}
      </div>
      {!!(pages.length || showCover) && (
        <div className="EP_Musikisum_Flipbook_Controls">
          <div className="EP_Musikisum_Flipbook_ControlsLeft">
            {!!(audioUrl && audioTimecodes?.some(tc => tc !== null)) && (
              <button
                type="button"
                className={`EP_Musikisum_Flipbook_AutoFlipBtn cursor-pointer rounded-[4px] px-2.5 py-1 text-[13px] hovered:border-[#1677ff] hovered:text-[#1677ff] ${autoFlip ? 'is-active text-[#1677ff] [background:#e6f4ff] [border:1px_solid_#1677ff]' : '[background:none] [border:1px_solid_#d9d9d9]'}`}
                onClick={() => setAutoFlip(prev => !prev)}
              >
                {autoFlip ? t('autoFlip') : t('manualFlip')}
              </button>
            )}
          </div>
          <div className="EP_Musikisum_Flipbook_ControlsCenter">
            <button
              type="button"
              className="EP_Musikisum_Flipbook_NavBtn"
              disabled={currentPage === 0 || (isPlaying && autoFlip)}
              onClick={() => pageFlipRef.current?.flipPrev()}
            >
              ‹
            </button>
            <span className="EP_Musikisum_Flipbook_PageIndicator">
              {currentPage + 1} / {totalPages}
            </span>
            <button
              type="button"
              className="EP_Musikisum_Flipbook_NavBtn"
              disabled={currentPage >= totalPages - 1 || (isPlaying && autoFlip)}
              onClick={() => pageFlipRef.current?.flipNext()}
            >
              ›
            </button>
          </div>
          <div className="EP_Musikisum_Flipbook_ControlsRight">
            <button
              type="button"
              className="EP_Musikisum_Flipbook_PrintBtn cursor-pointer rounded-[4px] px-2.5 py-1 text-[13px] [background:none] [border:1px_solid_#d9d9d9] hovered:border-[#1677ff] hovered:text-[#1677ff]"
              onClick={handlePrint}
            >
              {t('printButton')}
            </button>
          </div>
        </div>
      )}
      <div ref={printContainerRef} className="EP_Musikisum_Flipbook_PrintView hidden" />
      {!!audioUrl && (
        <div className="EP_Musikisum_Flipbook_Audio mx-auto mt-3 mb-0" style={{ width: `${audioWidth}%` }}>
          <MediaPlayer
            sourceUrl={getAccessibleUrl({ url: audioUrl, cdnRootUrl: clientConfig.cdnRootUrl })}
            playbackRange={audioPlaybackRange}
            screenMode={MEDIA_SCREEN_MODE.none}
            onProgress={handleProgress}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onEnded={() => setIsPlaying(false)}
            allowLoop
            allowPlaybackRate
          />
        </div>
      )}
    </div>
  );
}

FlipbookPageFlip.propTypes = {
  height: PropTypes.number,
  showCover: PropTypes.bool,
  coverTitle: PropTypes.string,
  coverSubtitle: PropTypes.string,
  coverEdition: PropTypes.string,
  audioUrl: PropTypes.string,
  audioPlaybackRange: PropTypes.arrayOf(PropTypes.number),
  audioWidth: PropTypes.number,
  audioTimecodes: PropTypes.arrayOf(PropTypes.number),
  disablePortrait: PropTypes.bool,
  pages: PropTypes.arrayOf(
    PropTypes.shape({
      key: PropTypes.string.isRequired,
      type: PropTypes.oneOf(['image', 'text', 'image+text', 'abc']).isRequired,
      image: PropTypes.string,
      text: PropTypes.string
    })
  ).isRequired
};
