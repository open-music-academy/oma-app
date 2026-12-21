import React, { useRef } from 'react';
import type { PointerEvent, ReactNode } from 'react';

// All values in percent of the size of the content
type Point = { x: number; y: number };
export type Region = Point & { width: number; height: number };

type DragOperation =
  // The corner opposite to the one that is dragged stays where it is
  { type: 'resize'; fixedCorner: Point } | { type: 'move'; pointerOffset: Point };

type RegionSelectorProps = {
  region: Region;
  onChange: (region: Region) => void;
  children: ReactNode;
};

const CORNERS = ['nw', 'ne', 'sw', 'se'] as const;
type Corner = (typeof CORNERS)[number];

// Half the size of a corner (8 px) outside the region
const CORNER_CLASSES: Record<Corner, string> = {
  nw: '-top-1 -left-1 cursor-nw-resize',
  ne: '-top-1 -right-1 cursor-ne-resize',
  sw: '-bottom-1 -left-1 cursor-sw-resize',
  se: '-right-1 -bottom-1 cursor-se-resize'
};

const limit = (value: number, max = 100) => Math.max(0, Math.min(max, value));

function getOppositeCorner({ x, y, width, height }: Region, corner: Corner): Point {
  return { x: corner.includes('w') ? x + width : x, y: corner.includes('n') ? y + height : y };
}

function createRegionBetween(fixedCorner: Point, pointer: Point): Region {
  const otherCorner = { x: limit(pointer.x), y: limit(pointer.y) };
  return {
    x: Math.min(fixedCorner.x, otherCorner.x),
    y: Math.min(fixedCorner.y, otherCorner.y),
    width: Math.abs(fixedCorner.x - otherCorner.x),
    height: Math.abs(fixedCorner.y - otherCorner.y)
  };
}

// Lets the user draw a rectangle on its content (an image), move it and change its size
function RegionSelector({ region, onChange, children }: RegionSelectorProps) {
  const operationRef = useRef<DragOperation | null>(null);

  const getPointerPosition = (event: PointerEvent<HTMLDivElement>): Point => {
    const bounds = event.currentTarget.getBoundingClientRect();
    return {
      x: ((event.clientX - bounds.left) / bounds.width) * 100,
      y: ((event.clientY - bounds.top) / bounds.height) * 100
    };
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0) {
      return;
    }

    const target = event.target as HTMLElement;
    const pointer = getPointerPosition(event);
    const corner = target.dataset.corner as Corner | undefined;

    event.currentTarget.setPointerCapture(event.pointerId);

    if (corner) {
      operationRef.current = { type: 'resize', fixedCorner: getOppositeCorner(region, corner) };
    } else if (target.closest('.RegionSelector-region')) {
      operationRef.current = { type: 'move', pointerOffset: { x: pointer.x - region.x, y: pointer.y - region.y } };
    } else {
      operationRef.current = { type: 'resize', fixedCorner: pointer };
      onChange({ ...pointer, width: 0, height: 0 });
    }
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const operation = operationRef.current;
    if (!operation) {
      return;
    }

    const pointer = getPointerPosition(event);
    if (operation.type === 'resize') {
      onChange(createRegionBetween(operation.fixedCorner, pointer));
    } else {
      onChange({
        ...region,
        x: limit(pointer.x - operation.pointerOffset.x, 100 - region.width),
        y: limit(pointer.y - operation.pointerOffset.y, 100 - region.height)
      });
    }
  };

  const handlePointerEnd = () => {
    operationRef.current = null;
  };

  return (
    <div
      className="RegionSelector relative inline-block touch-none"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      // Otherwise the browser would drag the image itself
      onMouseDown={event => event.preventDefault()}
    >
      <div
        // Light and dark dashes, so the region is visible on every image
        className="RegionSelector-region absolute cursor-move [border:2px_dashed_rgba(0,0,0,0.5)] [outline:2px_dashed_rgba(255,255,255,0.5)]"
        style={{
          left: `${region.x}%`,
          top: `${region.y}%`,
          width: `${region.width}%`,
          height: `${region.height}%`
        }}
      >
        {CORNERS.map(corner => (
          <div
            key={corner}
            data-corner={corner}
            className={`absolute size-2 [border:1px_solid_rgba(255,255,255,0.5)] [outline:1px_solid_rgba(0,0,0,0.5)] ${CORNER_CLASSES[corner]}`}
          />
        ))}
      </div>
      {children}
    </div>
  );
}

export default RegionSelector;
