import PropTypes from 'prop-types';
import classNames from 'classnames';
import DeleteButton from '../delete-button.tsx';
import { useTranslation } from 'react-i18next';
import PinIcon from '../icons/general/pin-icon.jsx';
import CloseIcon from '../icons/general/close-icon.jsx';
import { isTouchDevice } from '../../ui/browser-helper.js';
import { confirmDelete } from '../confirmation-dialogs.jsx';
import { usePercentageFormat } from '../locale-context.jsx';
import { getContrastColor } from '../../ui/color-helper.js';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ensureValidMediaPosition, formatMediaPosition } from '../../utils/media-utils.js';
import { noop } from '../../utils/noop.ts';

const MARKER_WIDTH_IN_PX = 14;
const MIN_PART_WIDTH_IN_PX = 35;
const MIN_PART_FRACTION_IN_PERCENTAGE = 0.005;

function Timeline({
  durationInMilliseconds = 0,
  parts,
  selectedPartIndex = -1,
  onPartAdd = noop,
  onPartDelete = noop,
  onStartPositionChange = noop,
  onPartClick = noop
}) {
  const timelineRef = useRef(null);
  const { t } = useTranslation('timeline');
  const formatPercentage = usePercentageFormat({ decimalPlaces: 2 });

  const [dragState, setDragState] = useState(null);
  const [newMarkerState, setNewMarkerState] = useState(null);
  const [newMarkerBounds, setNewMarkerBounds] = useState([]);
  const [timelineState, setTimelineState] = useState({ markers: [], segments: [], currentTimelineWidth: 0 });

  const handleSegmentDelete = segment => {
    confirmDelete(t, segment.title, () => {
      onPartDelete(segment.key);
    });
  };

  const handleDragStart = (event, index) => {
    if (event.type === 'mousedown') {
      event.preventDefault();
    }

    const marker = timelineState.markers[index];
    const prevMarker = timelineState.markers[index - 1];
    const nextMarker = timelineState.markers[index + 1];
    const timelineBounds = timelineRef.current.getBoundingClientRect();

    const bounds = {
      left: (prevMarker?.left || 0) + timelineState.minSegmentLength,
      right: (nextMarker?.left || timelineBounds.width) - timelineState.minSegmentLength
    };

    setDragState({ marker, bounds });
  };

  const handleDragEnd = useCallback(() => {
    setDragState(null);
  }, []);

  const handleDragMove = useCallback(
    event => {
      if (!timelineState.currentTimelineWidth) {
        return;
      }

      if (event.type === 'mousemove') {
        // Disable selection of DOM elements (e.g. text, image)
        event.preventDefault();
      }

      const timelineBounds = timelineRef.current.getBoundingClientRect();
      const currentLeft = (event.touches?.[0].clientX ?? event.clientX) - timelineBounds.left;
      const marker = { ...timelineState.markers.find(m => m.key === dragState.marker.key) };

      if (dragState.bounds.left > currentLeft && dragState.bounds.left !== marker.left) {
        marker.left = dragState.bounds.left;
      }
      if (dragState.bounds.left <= currentLeft && currentLeft <= dragState.bounds.right) {
        marker.left = currentLeft;
      }
      if (currentLeft > dragState.bounds.right && dragState.bounds.left !== marker.left) {
        marker.left = dragState.bounds.right;
      }

      setDragState(oldState => ({ ...oldState, marker }));
      setTimelineState(oldState => ({
        ...oldState,
        markers: oldState.markers.map(prevMarker => (prevMarker.key === marker.key ? marker : prevMarker))
      }));

      const newStartPosition = ensureValidMediaPosition(dragState.marker.left / timelineState.currentTimelineWidth);
      onStartPositionChange(dragState.marker.key, newStartPosition);
    },
    [dragState, timelineState, onStartPositionChange]
  );

  const createNewMarkerStateFromMouseEvent = event => {
    const timelineBounds = timelineRef.current.getBoundingClientRect();

    const timelineBarHeight = timelineBounds.height / 3;
    const segmentsBarMinTop = timelineBounds.top;
    const segmentsBarMaxTop = timelineBounds.top + timelineBarHeight;

    const isExceedingVerticalBounds = event.clientY > segmentsBarMaxTop || event.clientY < segmentsBarMinTop;
    const isExceedingHorizontalBounds =
      event.clientX < timelineBounds.x || event.clientX > timelineBounds.x + timelineBounds.width;
    if (isExceedingVerticalBounds || isExceedingHorizontalBounds) {
      return null;
    }

    const currentLeft = event.clientX - timelineBounds.left;

    const isOverlappingPin = timelineState.markers.some(
      marker =>
        currentLeft >= marker.left - MARKER_WIDTH_IN_PX / 2 && currentLeft <= marker.left + MARKER_WIDTH_IN_PX / 2
    );

    if (isOverlappingPin) {
      return null;
    }

    const isInBounds = newMarkerBounds.some(bounds => bounds.leftMin <= currentLeft && currentLeft <= bounds.leftMax);

    return { left: currentLeft, isInBounds };
  };

  const handleMarkersBarClick = event => {
    const clickedNewMarkerState = createNewMarkerStateFromMouseEvent(event);
    if (!dragState && timelineState.currentTimelineWidth && clickedNewMarkerState?.isInBounds) {
      const startPosition = ensureValidMediaPosition(clickedNewMarkerState.left / timelineState.currentTimelineWidth);
      setNewMarkerState(null);
      onPartAdd(startPosition);
    }
  };

  const handleMarkersBarMouseLeave = () => {
    setNewMarkerState(null);
  };

  const handleMarkersBarMouseMove = event => {
    if (!dragState) {
      setNewMarkerState(createNewMarkerStateFromMouseEvent(event));
    }
  };

  const handleSegmentClick = (event, segment) => {
    onPartClick(segment.key);
  };

  const updateStates = useCallback(() => {
    const timelineBounds = timelineRef.current.getBoundingClientRect();
    const currentTimelineWidth = timelineRef.current.clientWidth;
    const minSegmentWidth = Math.max(1, MIN_PART_FRACTION_IN_PERCENTAGE * currentTimelineWidth);
    const markers = parts.slice(1).map(part => ({ key: part.key, left: part.startPosition * currentTimelineWidth }));

    const segments = parts.map((part, index) => {
      const segment = { key: part.key, title: part.title, color: part.color };

      if (parts.length === 1) {
        segment.width = timelineBounds.width;
        return segment;
      }
      if (index === 0) {
        segment.width = markers[index].left;
        return segment;
      }
      if (index === parts.length - 1) {
        segment.width = timelineBounds.width - markers[index - 1].left;
        return segment;
      }
      segment.width = markers[index].left - markers[index - 1].left;
      return segment;
    });

    const markerBounds = parts
      .map((part, index) => {
        const nextPartStartPosition = parts[index + 1]?.startPosition || 1;
        const currentPartFraction = nextPartStartPosition - part.startPosition;

        if (currentPartFraction <= MIN_PART_FRACTION_IN_PERCENTAGE) {
          return null;
        }

        let leftMin = part.startPosition * currentTimelineWidth + minSegmentWidth;
        let leftMax = nextPartStartPosition * currentTimelineWidth - minSegmentWidth;
        const thereIsAlmostAPixelLeft = leftMax - leftMin <= 0;

        if (thereIsAlmostAPixelLeft) {
          leftMin -= 0.5;
          leftMax += 0.5;
        }
        return { leftMin, leftMax };
      })
      .filter(bound => bound);

    setNewMarkerBounds(markerBounds);
    setTimelineState({ markers, segments, currentTimelineWidth, minSegmentLength: minSegmentWidth });
  }, [parts]);

  useEffect(() => {
    if (timelineRef.current) {
      updateStates();
    }
  }, [timelineRef, updateStates]);

  useEffect(() => {
    window.addEventListener('resize', updateStates);
    window.addEventListener('fullscreenchange', updateStates);

    return () => {
      window.removeEventListener('resize', updateStates);
      window.removeEventListener('fullscreenchange', updateStates);
    };
  }, [updateStates]);

  useEffect(() => {
    if (!dragState) {
      return () => {};
    }
    const moveEventName = isTouchDevice() ? 'touchmove' : 'mousemove';
    const endEventName = isTouchDevice() ? 'touchend' : 'mouseup';
    window.addEventListener(moveEventName, handleDragMove);
    window.addEventListener(endEventName, handleDragEnd);
    return () => {
      window.removeEventListener(moveEventName, handleDragMove);
      window.removeEventListener(endEventName, handleDragEnd);
    };
  }, [dragState, handleDragMove, handleDragEnd]);

  const renderExistingMarker = (marker, index) => {
    const percentage = marker.left / timelineState.currentTimelineWidth;
    const markerText = formatMediaPosition({
      position: percentage,
      duration: durationInMilliseconds,
      formatPercentage
    });
    const dragStartTriggerPropName = isTouchDevice() ? 'onTouchStart' : 'onMouseDown';

    return (
      <div
        key={marker.key}
        style={{ left: `${marker.left - MARKER_WIDTH_IN_PX / 2}px` }}
        className="absolute bottom-[2px] cursor-col-resize text-primary"
      >
        {!!dragState && <div className="text-[length:75%]">{markerText}</div>}
        <div {...{ [dragStartTriggerPropName]: event => handleDragStart(event, index) }}>
          <PinIcon />
        </div>
      </div>
    );
  };

  const renderNewMarker = () => {
    if (!timelineState.currentTimelineWidth) {
      return null;
    }

    const percentage = newMarkerState.left / timelineState.currentTimelineWidth;
    const markerText = formatMediaPosition({
      position: percentage,
      duration: durationInMilliseconds,
      formatPercentage
    });

    return (
      <div
        key="new-marker"
        className="absolute bottom-[2px] text-border-dark"
        style={{ left: `${newMarkerState.left - MARKER_WIDTH_IN_PX / 2}px` }}
      >
        <div
          className={classNames('text-[length:75%]', newMarkerState.isInBounds ? 'text-success' : 'text-destructive')}
        >
          {markerText}
        </div>
        {!!newMarkerState.isInBounds && <PinIcon />}
        {!newMarkerState.isInBounds && <CloseIcon />}
      </div>
    );
  };

  const renderSegment = (segment, index) => {
    const style = { width: `${segment.width}px` };
    const classes = classNames(
      'truncate text-center leading-[30px] [border-left:1px_dotted_#FFFFFF] [border-right:1px_dotted_var(--oma-border-dark)] first-of-type:[border-left:none] last-of-type:[border-right:none] hovered:cursor-pointer hovered:[box-shadow:0px_-2px_2px_var(--oma-border)]',
      index === selectedPartIndex && timelineState.segments.length > 1 && '[box-shadow:0px_-2px_2px_var(--oma-border)]'
    );

    if (segment.color) {
      style.backgroundColor = segment.color;
      style.color = getContrastColor(segment.color);
    }

    return (
      <div key={segment.key} style={style} className={classes} onClick={event => handleSegmentClick(event, segment)}>
        {segment.title}
      </div>
    );
  };

  const renderNewSegmentStart = () => {
    return (
      <div
        className="absolute h-[30px] [border-right:1px_dotted_#FFFFFF]"
        style={{ left: `${newMarkerState.left}px` }}
      />
    );
  };

  const renderDeleteSegment = (segment, index) => {
    const style = { width: `${segment.width}px` };
    const classes = classNames(
      'flex items-center justify-center [border-right:1px_dotted_var(--oma-border)] last-of-type:[border-right:none]',
      index === selectedPartIndex && timelineState.segments.length > 1
        ? 'bg-[#f2f2f2] [box-shadow:0px_2px_10px_var(--oma-border)]'
        : 'bg-background-light'
    );

    return (
      <div key={segment.key} className={classes} style={style}>
        {segment.width >= MIN_PART_WIDTH_IN_PX && (
          <DeleteButton onClick={() => handleSegmentDelete(segment)} disabled={timelineState.segments.length === 1} />
        )}
      </div>
    );
  };

  const nonTouchOnlyHoverHandlers = isTouchDevice()
    ? {}
    : { onMouseMove: handleMarkersBarMouseMove, onMouseLeave: handleMarkersBarMouseLeave };

  return (
    <div
      className={classNames('Timeline mx-0 my-5 flex select-none flex-col', { 'is-dragging': !!dragState })}
      ref={timelineRef}
    >
      <div
        className="Timeline-markersBar relative flex h-[30px] hovered:bg-background-light"
        onClick={handleMarkersBarClick}
        {...nonTouchOnlyHoverHandlers}
      >
        {parts.length <= 1 && (
          <div className="Timeline-markersBarPlaceholder flex w-full items-center bg-background-light pl-[5px] text-(length:--oma-font-size-sm) italic hovered:hidden [.Timeline-markersBar:hover_&]:hidden">
            {isTouchDevice() ? t('markersBarPlaceholderTouch') : t('markersBarPlaceholderNonTouch')}
          </div>
        )}
        {timelineState.markers.map(renderExistingMarker)}
        {!!newMarkerState && renderNewMarker()}
      </div>
      <div className="relative">
        {!!newMarkerState && renderNewSegmentStart()}
        <div className="flex h-[30px] bg-primary text-white">{timelineState.segments.map(renderSegment)}</div>
      </div>
      <div className="flex h-[30px]">{timelineState.segments.map(renderDeleteSegment)}</div>
    </div>
  );
}

Timeline.propTypes = {
  durationInMilliseconds: PropTypes.number,
  onPartAdd: PropTypes.func,
  onPartClick: PropTypes.func,
  onPartDelete: PropTypes.func,
  onStartPositionChange: PropTypes.func,
  parts: PropTypes.arrayOf(
    PropTypes.shape({
      key: PropTypes.string.isRequired,
      title: PropTypes.string,
      color: PropTypes.string,
      startPosition: PropTypes.number.isRequired
    })
  ).isRequired,
  selectedPartIndex: PropTypes.number
};

export default Timeline;
