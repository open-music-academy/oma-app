import abcjs from 'abcjs';
import { cn } from 'cn';
import { flushSync } from 'react-dom';
import PageFlipModule from 'page-flip';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import ClientConfig from '../../bootstrap/client-config.js';
import { MEDIA_SCREEN_MODE } from '../../domain/constants.ts';
import { useService } from '../../components/container-context.js';
import { getAccessibleUrl } from '../../utils/source-utils.ts';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.ts';
import MediaPlayer from '../../components/media-player/media-player.tsx';
import type { AbcVisualParams } from 'abcjs';
import type { PageFlip } from 'page-flip';
import type { FlipbookPage } from './flipbook-info.tsx';
import type { MediaRange } from '../../components/media-player/media-range-selector.tsx';

const ABC_OPTIONS: AbcVisualParams = {
  paddingtop: 0,
  paddingbottom: 10,
  paddingright: 0,
  paddingleft: 0,
  responsive: 'resize'
};

const { PageFlip: PageFlipBook } = PageFlipModule;

const MIN_PAGES = 4;
const PORTRAIT_THRESHOLD = 600;
const CONTENT_SCALE_REF = 500;

function createPadPage(index: number): FlipbookPage {
  return { key: `__pad_${index}`, type: 'image', image: '', text: '' };
}

const DEFAULT_AUDIO_PLAYBACK_RANGE: MediaRange = [0, 1];
const DEFAULT_AUDIO_TIMECODES: (number | null)[] = [];

// The pages are built as DOM elements, not with React: page-flip takes and moves them. A page holds an image or one
// content element: a text, a text with an image, a text with a notation, or a cover's texts.
const PAGE_CLASS_NAME =
  'FlipbookPage relative overflow-hidden before:pointer-events-none before:absolute before:inset-0 before:z-1 before:content-[""] before:[background:linear-gradient(to_right,rgba(0,0,0,0.12)_0,transparent_8px,transparent_calc(100%-8px),rgba(0,0,0,0.12)_100%)]';
const CONTENT_PAGE_CLASS_NAME = `${PAGE_CLASS_NAME} bg-[#f0f0f0]`;
const COVER_PAGE_CLASS_NAME = `${PAGE_CLASS_NAME} bg-[#2c5f8a]`;

const PAGE_CONTENT_CLASS_NAME = 'box-border overflow-hidden bg-[#f9f6ee] p-[8%_10%_13%]';
const COVER_CONTENT_CLASS_NAME = 'box-border flex flex-col px-[10%] py-4 text-center text-[#a8c8e8]';
const RENDERED_TEXT_CLASS_NAME = 'Markdown overflow-hidden [word-break:break-word]';

// The content is laid out for a page of 500 px (CONTENT_SCALE_REF) and scaled to the page's width; the small preview
// in the editor has a fixed scale
const DISPLAY_SCALE_CLASS_NAME =
  'h-[calc(100%/var(--flipbook-content-scale,1))] [zoom:var(--flipbook-content-scale,1)]';
const EDITOR_PREVIEW_SCALE_CLASS_NAME = 'h-[400%] [zoom:0.25]';

const TEXT_BUTTON_CLASS_NAME =
  'cursor-pointer rounded-[4px] border px-2.5 py-1 text-[13px] hovered:border-[#1677ff] hovered:text-[#1677ff]';
const NAVIGATION_BUTTON_CLASS_NAME =
  'cursor-pointer rounded-[4px] border border-[#d9d9d9] bg-transparent px-[14px] py-1 text-[24px] leading-none enabled:hovered:border-[#1677ff] enabled:hovered:text-[#1677ff] disabled:cursor-not-allowed disabled:opacity-30';

// A copy of a page for the print view: one sheet for each page, as high as its content, without scaling
function createPrintPage(pageElement: HTMLElement) {
  const printPage = pageElement.cloneNode(true) as HTMLElement;
  printPage.className = cn(
    printPage.className,
    'box-border w-full break-inside-avoid break-after-page overflow-visible p-[20mm_10mm] before:hidden'
  );
  const content = printPage.firstElementChild;
  if (content instanceof HTMLImageElement) {
    content.className = 'mx-auto max-h-[calc(100vh-40mm)] max-w-full w-auto!';
  } else if (content) {
    content.className = cn(content.className, 'h-auto overflow-visible p-0 [zoom:1]');
  }
  return printPage;
}

type FlipbookPageFlipProps = {
  pages: FlipbookPage[];
  height?: number;
  showCover?: boolean;
  coverTitle?: string;
  coverSubtitle?: string;
  coverEdition?: string;
  audioUrl?: string;
  audioPlaybackRange?: MediaRange;
  audioWidth?: number;
  // For each page the second at which the book turns to it
  audioTimecodes?: (number | null)[];
  // The small preview in the editor: always two pages, no controls
  isEditorPreview?: boolean;
};

export default function FlipbookPageFlip({
  pages,
  height = 550,
  showCover = false,
  coverTitle = '',
  coverSubtitle = '',
  coverEdition = '',
  audioUrl = '',
  audioPlaybackRange = DEFAULT_AUDIO_PLAYBACK_RANGE,
  audioWidth = 100,
  audioTimecodes = DEFAULT_AUDIO_TIMECODES,
  isEditorPreview = false
}: FlipbookPageFlipProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const printContainerRef = useRef<HTMLDivElement>(null);
  const pageFlipRef = useRef<PageFlip | null>(null);
  const currentPageRef = useRef(0);
  const isPlayingRef = useRef(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [autoFlip, setAutoFlip] = useState(true);
  const [isSinglePage, setIsSinglePage] = useState(
    () => !isEditorPreview && typeof window !== 'undefined' && window.innerWidth < PORTRAIT_THRESHOLD
  );
  const clientConfig = useService(ClientConfig) as { cdnRootUrl: string };
  const gfm = useService(GithubFlavoredMarkdown) as GithubFlavoredMarkdown;
  const { t } = useTranslation('musikisum/educandu-plugin-flipbook');

  const handlePrint = () => {
    // window.print() blocks, so the print view must be rendered before
    flushSync(() => setIsPrinting(true));
    window.addEventListener('afterprint', () => setIsPrinting(false), { once: true });
    window.print();
  };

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
    if (isEditorPreview) {
      return () => {};
    }
    const container = containerRef.current;
    if (!container) {
      return () => {};
    }

    const updateContentScale = (w: number) => {
      if (w > 0 && wrapperRef.current) {
        const pageWidth = w < PORTRAIT_THRESHOLD ? w : w / 2;
        const scale = Math.min(1, pageWidth / CONTENT_SCALE_REF);
        wrapperRef.current.style.setProperty('--flipbook-content-scale', String(scale));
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
  }, [isEditorPreview]);

  const handleProgress = useCallback(
    (progressMs: number) => {
      if (!isPlayingRef.current || !autoFlip || !audioTimecodes?.length) {
        return;
      }
      const progressSecs = progressMs / 1000;
      const coverOffset = showCover ? 2 : 0;
      let targetContentPage = 0;
      for (let i = 0; i < audioTimecodes.length; i += 1) {
        if (audioTimecodes[i] !== null && progressSecs >= (audioTimecodes[i] as number)) {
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
    bookEl.className = 'overflow-hidden';
    container.appendChild(bookEl);

    const pageElements: HTMLElement[] = [];
    const scaleClassName = isEditorPreview ? EDITOR_PREVIEW_SCALE_CLASS_NAME : DISPLAY_SCALE_CLASS_NAME;

    const appendPage = (el: HTMLElement) => {
      bookEl.appendChild(el);
      pageElements.push(el);
    };

    const buildFrontCoverEl = () => {
      const el = document.createElement('div');
      el.className = COVER_PAGE_CLASS_NAME;
      el.dataset.density = 'hard';

      const contentEl = document.createElement('div');
      contentEl.className = cn(COVER_CONTENT_CLASS_NAME, 'pt-[30%]', scaleClassName);

      if (coverTitle) {
        const titleEl = document.createElement('div');
        titleEl.className = 'FlipbookCoverTitle mb-3 text-[40px] leading-[normal] font-bold [word-wrap:break-word]';
        titleEl.innerHTML = gfm.render(coverTitle, { cdnRootUrl: clientConfig.cdnRootUrl });
        contentEl.appendChild(titleEl);
      }

      if (coverSubtitle) {
        const subtitleEl = document.createElement('div');
        subtitleEl.className = `FlipbookText FlipbookCoverSubtitle flex-1 text-[28px] leading-[normal] ${RENDERED_TEXT_CLASS_NAME}`;
        subtitleEl.innerHTML = gfm.render(coverSubtitle, { cdnRootUrl: clientConfig.cdnRootUrl, renderMedia: true });
        contentEl.appendChild(subtitleEl);
      }

      if (coverEdition) {
        const editionEl = document.createElement('div');
        editionEl.className = 'mt-auto mb-9 text-[24px]';
        editionEl.textContent = coverEdition;
        contentEl.appendChild(editionEl);
      }

      el.appendChild(contentEl);
      return el;
    };

    const buildBackCoverEl = () => {
      const el = document.createElement('div');
      el.className = COVER_PAGE_CLASS_NAME;
      el.dataset.density = 'hard';

      const contentEl = document.createElement('div');
      contentEl.className = cn(COVER_CONTENT_CLASS_NAME, 'justify-end pb-6', scaleClassName);

      const omaEl = document.createElement('div');
      omaEl.className = 'mb-6 text-[24px]';
      omaEl.textContent = 'openmusic.academy';
      contentEl.appendChild(omaEl);

      el.appendChild(contentEl);
      return el;
    };

    if (showCover) {
      appendPage(buildFrontCoverEl());
    }

    const abcRenderQueue: { el: HTMLElement; code: string }[] = [];

    paddedPages.forEach(page => {
      const el = document.createElement('div');
      el.className = CONTENT_PAGE_CLASS_NAME;
      if (page.type === 'text' || page.type === 'image+text' || page.type === 'abc') {
        el.style.background = '#f9f6ee';
      }

      if (page.type === 'image' && page.image) {
        const img = document.createElement('img');
        img.src = getAccessibleUrl({ url: page.image, cdnRootUrl: clientConfig.cdnRootUrl });
        img.alt = '';
        if (isEditorPreview) {
          img.className = 'h-full object-contain';
        }
        el.appendChild(img);
      }

      if (page.type === 'text' && page.text) {
        const textEl = document.createElement('div');
        textEl.className = cn(PAGE_CONTENT_CLASS_NAME, RENDERED_TEXT_CLASS_NAME, scaleClassName);
        textEl.innerHTML = gfm.render(page.text, { cdnRootUrl: clientConfig.cdnRootUrl, renderMedia: true });
        el.appendChild(textEl);
      }

      if (page.type === 'image+text') {
        const imagePosition = page.imagePosition ?? 'none';
        const imageSize = page.imageSize ?? 100;
        const isFloat = imagePosition === 'left' || imagePosition === 'right';

        const layoutEl = document.createElement('div');
        layoutEl.className = cn(PAGE_CONTENT_CLASS_NAME, !isFloat && 'flex flex-col gap-2', scaleClassName);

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

        const appendText = (text: string) => {
          if (text.trim()) {
            if (isFloat) {
              const temp = document.createElement('div');
              temp.innerHTML = gfm.render(text, { cdnRootUrl: clientConfig.cdnRootUrl, renderMedia: true });
              while (temp.firstChild) {
                layoutEl.appendChild(temp.firstChild);
              }
            } else {
              const textEl = document.createElement('div');
              textEl.className = `FlipbookText ${RENDERED_TEXT_CLASS_NAME}`;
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
        layoutEl.className = cn(PAGE_CONTENT_CLASS_NAME, 'flex flex-col gap-2', scaleClassName);

        const notationEl = document.createElement('div');
        notationEl.style.background = '#f9f6ee';

        const markdownText = page.markdown ?? '';
        const parts = markdownText.split('@ABC');

        const makeTextEl = (text: string) => {
          const div = document.createElement('div');
          div.className = `FlipbookText ${RENDERED_TEXT_CLASS_NAME}`;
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

      appendPage(el);
    });

    if (showCover) {
      appendPage(buildBackCoverEl());
    }

    abcRenderQueue.forEach(({ el, code }) => abcjs.renderAbc(el, code, ABC_OPTIONS));

    const printContainer = printContainerRef.current;
    if (printContainer) {
      printContainer.innerHTML = '';
      pageElements.forEach(pageElement => printContainer.appendChild(createPrintPage(pageElement)));
    }

    setTotalPages(coverCount + paddedPages.length);

    const containerWidth = container.offsetWidth;
    const singlePageMode = !isEditorPreview && containerWidth > 0 && containerWidth < PORTRAIT_THRESHOLD;

    let pageFlip: PageFlip;
    try {
      pageFlip = new PageFlipBook(bookEl, {
        width: 400,
        height: height ?? 550,
        size: 'stretch',
        minWidth: singlePageMode ? Math.ceil(containerWidth / 2) + 1 : 100,
        maxWidth: 1000,
        usePortrait: true,
        showCover: !!showCover,
        mobileScrollSupport: true
      });
      pageFlip.loadFromHTML(pageElements);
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
    <div ref={wrapperRef} className={cn('relative w-full', isPrinting && 'print:visible print:static')}>
      <div className={cn('relative', isPrinting && 'print:hidden')}>
        <div
          ref={containerRef}
          className={cn(
            'w-full',
            !isEditorPreview && 'shadow-[-10px_0_20px_rgba(0,0,0,0.15),10px_0_20px_rgba(0,0,0,0.15)]'
          )}
        />
        {!!isPlaying && !!autoFlip && <div className="absolute inset-0 z-10 cursor-default" />}
      </div>
      {!isEditorPreview && !!(pages.length || showCover) && (
        <div className={cn('mt-3 flex items-center', isPrinting && 'print:hidden')}>
          <div className="flex-1">
            {!!(audioUrl && audioTimecodes?.some(tc => tc !== null)) && (
              <button
                type="button"
                aria-pressed={autoFlip}
                className={cn(
                  TEXT_BUTTON_CLASS_NAME,
                  autoFlip ? 'border-[#1677ff] bg-[#e6f4ff] text-[#1677ff]' : 'border-[#d9d9d9] bg-transparent'
                )}
                onClick={() => setAutoFlip(prev => !prev)}
              >
                {autoFlip ? t('autoFlip') : t('manualFlip')}
              </button>
            )}
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              aria-label="Previous page"
              className={NAVIGATION_BUTTON_CLASS_NAME}
              disabled={currentPage === 0 || (isPlaying && autoFlip)}
              onClick={() => pageFlipRef.current?.flipPrev()}
            >
              ‹
            </button>
            <span className="min-w-[60px] text-center">
              {currentPage + 1} / {totalPages}
            </span>
            <button
              type="button"
              aria-label="Next page"
              className={NAVIGATION_BUTTON_CLASS_NAME}
              disabled={currentPage >= totalPages - 1 || (isPlaying && autoFlip)}
              onClick={() => pageFlipRef.current?.flipNext()}
            >
              ›
            </button>
          </div>
          <div className="flex flex-1 justify-end">
            <button
              type="button"
              className={cn(TEXT_BUTTON_CLASS_NAME, 'border-[#d9d9d9] bg-transparent')}
              onClick={handlePrint}
            >
              {t('printButton')}
            </button>
          </div>
        </div>
      )}
      <div ref={printContainerRef} className={cn('hidden w-full', isPrinting && 'print:block')} />
      {!!audioUrl && (
        <div className={cn('mx-auto mt-3 mb-0', isPrinting && 'print:hidden')} style={{ width: `${audioWidth}%` }}>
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
