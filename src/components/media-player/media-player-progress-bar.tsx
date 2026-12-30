import { cn } from 'cn';
import { isTouchDevice } from '../../ui/browser-helper.ts';
import { usePercentageFormat } from '../locale-context.tsx';
import React, { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { ensureValidMediaPosition, formatMediaPosition } from '../../utils/media-utils.ts';
import { noop } from '../../utils/noop.ts';
import type { MouseEvent as ReactMouseEvent, TouchEvent as ReactTouchEvent } from 'react';

const TOOLTIP_WIDTH_IN_PX = 60;
const MARK_TIMECODE_WIDTH_IN_PX = 40;

// The bar that shows the progress and the parts of a medium, and seeks with the mouse or a finger. The class
// MediaPlayerProgressBar is what the playback e2e tests find it by.

type MediaPart = { startPosition: number; text?: string };

type MediaPlayerProgressBarProps = {
  allowPartClick?: boolean;
  disabled?: boolean;
  durationInMilliseconds?: number;
  millisecondsLength?: number;
  playedMilliseconds?: number;
  parts?: MediaPart[];
  onSeek?: (milliseconds: number) => void;
  onSeekStart?: () => void;
  onSeekEnd?: () => void;
};

const DEFAULT_MEDIA_PLAYER_PROGRESS_BAR_PARTS: MediaPart[] = [{ startPosition: 0 }];

function MediaPlayerProgressBar({
  allowPartClick = false,
  disabled = false,
  durationInMilliseconds = 0,
  millisecondsLength = 0,
  playedMilliseconds = 0,
  parts = DEFAULT_MEDIA_PLAYER_PROGRESS_BAR_PARTS,
  onSeek = noop,
  onSeekStart = noop,
  onSeekEnd = noop
}: MediaPlayerProgressBarProps) {
  const progressBarRef = useRef<HTMLDivElement>(null);
  const isMediaLoaded = !!durationInMilliseconds;

  const [isDragging, setIsDragging] = useState(false);
  const [tooltipState, setTooltipState] = useState<{ title: string; left: number } | null>(null);
  const formatPercentage: (value: number) => string = usePercentageFormat({ decimalPlaces: 2 });
  const [progressBarWidthInPx, setProgressBarWidthInPx] = useState(0);

  const stopDragging = () => {
    setTooltipState(null);
    setIsDragging(false);
    onSeekEnd();
  };

  const captureProgressBarWidth = useCallback(() => {
    setProgressBarWidthInPx(progressBarRef.current?.clientWidth || 0);
  }, [progressBarRef]);

  const convertClientXToPosition = useCallback(
    (clientX: number) => {
      const barLeft = progressBarRef.current?.getBoundingClientRect().left ?? 0;
      const currentLeft = Math.max(clientX - barLeft, 0);
      const position = progressBarWidthInPx ? currentLeft / progressBarWidthInPx : 0;
      return ensureValidMediaPosition(position);
    },
    [progressBarWidthInPx]
  );

  const seekToClientX = useCallback(
    (clientX: number) => {
      const position = convertClientXToPosition(clientX);

      setTooltipState({
        title: formatMediaPosition({
          formatPercentage,
          position,
          duration: durationInMilliseconds,
          millisecondsLength
        }),
        left: position * progressBarWidthInPx - TOOLTIP_WIDTH_IN_PX / 2
      });

      onSeek(position * durationInMilliseconds);
    },
    [
      convertClientXToPosition,
      formatPercentage,
      durationInMilliseconds,
      progressBarWidthInPx,
      millisecondsLength,
      onSeek
    ]
  );

  const handleBarMouseHover = (event: ReactMouseEvent) => {
    if (!isMediaLoaded || isDragging || isTouchDevice()) {
      return;
    }

    const position = convertClientXToPosition(event.clientX);

    setTooltipState({
      title: formatMediaPosition({ formatPercentage, position, duration: durationInMilliseconds, millisecondsLength }),
      left: position * progressBarWidthInPx - TOOLTIP_WIDTH_IN_PX / 2
    });
  };

  const handleBarMouseLeave = () => {
    if (isDragging) {
      return;
    }
    setTooltipState(null);
  };

  const handleBarMouseDown = (event: ReactMouseEvent) => {
    if (!isMediaLoaded || isTouchDevice()) {
      return;
    }
    onSeekStart();
    setIsDragging(true);
    seekToClientX(event.clientX);
  };

  const handleBarTouchStart = (event: ReactTouchEvent) => {
    if (!isMediaLoaded) {
      return;
    }
    onSeekStart();
    setIsDragging(true);
    seekToClientX(event.touches[0].clientX);
  };

  const handleWindowMouseMove = useCallback(
    (event: MouseEvent) => {
      // Disable selection of DOM elements (e.g. text, image)
      event.preventDefault();
      seekToClientX(event.clientX);
    },
    [seekToClientX]
  );

  const handleWindowTouchMove = useCallback(
    (event: TouchEvent) => {
      seekToClientX(event.touches[0].clientX);
    },
    [seekToClientX]
  );

  const handleWindowTouchEnd = stopDragging;
  const handleWindowMouseUp = stopDragging;

  const handlePartClick = (part: MediaPart) => {
    if (allowPartClick) {
      onSeek(part.startPosition * durationInMilliseconds);
    }
  };

  useEffect(() => {
    captureProgressBarWidth();
    window.addEventListener('resize', captureProgressBarWidth);
    window.addEventListener('fullscreenchange', captureProgressBarWidth);

    return () => {
      window.removeEventListener('resize', captureProgressBarWidth);
      window.removeEventListener('fullscreenchange', captureProgressBarWidth);
    };
  }, [captureProgressBarWidth]);

  useEffect(() => {
    if (!isDragging) {
      return () => {};
    }

    if (isTouchDevice()) {
      window.addEventListener('touchmove', handleWindowTouchMove);
      window.addEventListener('touchend', handleWindowTouchEnd);
    } else {
      window.addEventListener('mousemove', handleWindowMouseMove);
      window.addEventListener('mouseup', handleWindowMouseUp);
    }

    return () => {
      if (isTouchDevice()) {
        window.removeEventListener('touchmove', handleWindowTouchMove);
        window.removeEventListener('touchend', handleWindowTouchEnd);
      } else {
        window.removeEventListener('mousemove', handleWindowMouseMove);
        window.removeEventListener('mouseup', handleWindowMouseUp);
      }
    };
  }, [isDragging, handleWindowMouseMove, handleWindowMouseUp, handleWindowTouchMove, handleWindowTouchEnd]);

  const renderPartStart = (part: MediaPart) => {
    if (part.startPosition === 0) {
      return <Fragment key={part.startPosition} />;
    }

    const leftPx = progressBarWidthInPx * part.startPosition;
    const markTextClasses = cn(
      'absolute top-[15px] text-center text-(length:--oma-font-size-xs) text-foreground',
      !disabled && allowPartClick ? 'cursor-pointer' : 'cursor-default'
    );

    return (
      <Fragment key={part.startPosition}>
        <div
          className="absolute top-px left-0 h-2 [border-left:1px_dotted_var(--oma-border-dark)] [border-right:1px_dotted_#FFFFFF] group-hovered/progress:top-0 group-hovered/progress:h-[10px] group-hovered/progress:p-0"
          style={{ left: `${leftPx}px` }}
        />
        <div
          className={markTextClasses}
          style={{ width: `${MARK_TIMECODE_WIDTH_IN_PX}px`, left: `${leftPx - MARK_TIMECODE_WIDTH_IN_PX / 2}px` }}
          onClick={disabled ? undefined : () => handlePartClick(part)}
        >
          {part.text
            || formatMediaPosition({
              position: part.startPosition,
              duration: durationInMilliseconds,
              millisecondsLength,
              formatPercentage
            })}
        </div>
      </Fragment>
    );
  };

  const rootClasses = cn(
    'MediaPlayerProgressBar relative mt-5 mr-0 mb-[30px] ml-0 h-2 w-full px-0 py-px',
    !disabled && isMediaLoaded && 'group/progress hovered:cursor-pointer hovered:p-0'
  );
  const interractionOverlayClasses = cn('absolute top-0 left-0 h-2.5 w-full', disabled && 'hovered:cursor-not-allowed');

  const currentProgressInPx =
    !disabled && isMediaLoaded ? (playedMilliseconds / durationInMilliseconds) * progressBarWidthInPx : 0;

  return (
    <div className={rootClasses} ref={progressBarRef}>
      <div className="h-2 w-full bg-background-base px-0 py-px group-hovered/progress:top-0 group-hovered/progress:h-[10px] group-hovered/progress:p-0" />
      {!disabled && !!tooltipState && (
        <div
          className="absolute top-[-40px] z-(--oma-z-overlay) flex flex-col items-center justify-center"
          style={{ width: `${TOOLTIP_WIDTH_IN_PX}px`, left: `${tooltipState.left}px` }}
        >
          <div className="rounded-md bg-tooltip px-2 py-1 text-(length:--oma-font-size-sm) text-white">
            {tooltipState.title}
          </div>
          <div className="[border-left:5px_solid_transparent] [border-right:5px_solid_transparent] [border-top:5px_solid_var(--oma-tooltip-background)]" />
        </div>
      )}
      <div
        className="absolute top-px left-0 h-2 bg-[#c0cddd] group-hovered/progress:top-0 group-hovered/progress:h-[10px] group-hovered/progress:p-0"
        style={{ width: `${currentProgressInPx}px` }}
      />
      {!!isMediaLoaded && parts.map(renderPartStart)}
      <div
        className={interractionOverlayClasses}
        onMouseDown={disabled ? undefined : handleBarMouseDown}
        onTouchStart={disabled ? undefined : handleBarTouchStart}
        onMouseOver={disabled ? undefined : handleBarMouseHover}
        onMouseMove={disabled ? undefined : handleBarMouseHover}
        onMouseLeave={disabled ? undefined : handleBarMouseLeave}
      />
    </div>
  );
}

export default MediaPlayerProgressBar;
