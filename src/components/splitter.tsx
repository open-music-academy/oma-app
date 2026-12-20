import { cn } from 'cn';
import React, { Children, isValidElement, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent, ReactElement, ReactNode } from 'react';

/*
 * Resizable panels side by side with the props of antd's Splitter that the application uses (Phase 5, step 11,
 * D-063): Splitter.Panel children with a default size and a minimum size (in percent of the width, or pixels), a bar
 * between two panels that is dragged with the pointer, in antd's look (a thin line with a darker grip, light blue on
 * hover). The parts are marked with data-slot (splitter, splitter-panel, splitter-bar).
 */

type Size = string | number;

type PanelProps = { defaultSize?: Size; min?: Size; resizable?: boolean; children?: ReactNode };

type SplitterProps = { layout?: 'horizontal'; style?: CSSProperties; className?: string; children?: ReactNode };

function Panel(_props: PanelProps) {
  return null;
}

// A size in pixels, from a percentage of the given width or a number of pixels
function toPixels(size: Size | undefined, width: number) {
  if (size === undefined) {
    return undefined;
  }
  if (typeof size === 'string' && size.trim().endsWith('%')) {
    return (Number.parseFloat(size) / 100) * width;
  }
  return Number.parseFloat(String(size));
}

function Splitter({ style, className, children }: SplitterProps) {
  const panels = Children.toArray(children).filter((child): child is ReactElement<PanelProps> => isValidElement(child));
  const containerRef = useRef<HTMLDivElement>(null);
  // The panel sizes as fractions of the width, so that they keep their proportions when the width changes
  const [fractions, setFractions] = useState<number[] | null>(null);
  const [activeBar, setActiveBar] = useState<number | null>(null);

  useLayoutEffect(() => {
    const width = containerRef.current?.clientWidth ?? 0;
    if (fractions || !width) {
      return;
    }
    const sizes = panels.map(panel => toPixels(panel.props.defaultSize, width));
    const known = sizes.reduce<number>((sum, size) => sum + (size ?? 0), 0);
    const unknownCount = sizes.filter(size => size === undefined).length;
    const rest = unknownCount ? Math.max(0, width - known) / unknownCount : 0;
    setFractions(sizes.map(size => (size ?? rest) / width));
  }, [fractions, panels]);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>, index: number) => {
    const container = containerRef.current;
    if (!container || !fractions) {
      return;
    }
    event.preventDefault();
    const width = container.clientWidth;
    const startX = event.clientX;
    const startFractions = fractions;
    const pairTotal = startFractions[index] + startFractions[index + 1];
    const minBefore = (toPixels(panels[index].props.min, width) ?? 0) / width;
    const minAfter = (toPixels(panels[index + 1].props.min, width) ?? 0) / width;
    setActiveBar(index);

    const handleMove = (moveEvent: globalThis.PointerEvent) => {
      const delta = (moveEvent.clientX - startX) / width;
      const before = Math.min(Math.max(startFractions[index] + delta, minBefore), pairTotal - minAfter);
      setFractions(
        startFractions.map((fraction, i) => {
          if (i === index) {
            return before;
          }
          return i === index + 1 ? pairTotal - before : fraction;
        })
      );
    };
    const handleUp = () => {
      setActiveBar(null);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  return (
    <div
      ref={containerRef}
      data-slot="splitter"
      className={cn('flex size-full flex-row items-stretch text-sm text-foreground', className)}
      style={style}
    >
      {panels.map((panel, index) => {
        const isResizable = panel.props.resizable !== false && panels[index + 1]?.props.resizable !== false;
        return (
          <React.Fragment key={index}>
            <div
              data-slot="splitter-panel"
              data-slot-content
              className="grow-0 overflow-auto px-px [scrollbar-width:thin]"
              style={{ flexBasis: fractions ? `${fractions[index] * 100}%` : (panel.props.defaultSize ?? 'auto') }}
            >
              {panel.props.children}
            </div>
            {index < panels.length - 1 && (
              <div data-slot="splitter-bar" className="relative w-0 flex-none select-none">
                <div
                  data-active={activeBar === index ? '' : undefined}
                  className={cn(
                    'absolute top-1/2 left-1/2 z-1 h-full w-1.5 -translate-1/2 touch-none data-active:z-2',
                    'before:absolute before:top-1/2 before:left-1/2 before:h-full before:w-0.5 before:-translate-1/2 before:bg-black/4 before:content-[""]',
                    'after:absolute after:top-1/2 after:left-1/2 after:h-5 after:w-0.5 after:-translate-1/2 after:bg-black/15 after:content-[""]',
                    isResizable
                      ? 'cursor-col-resize not-data-active:hover:before:bg-primary-background data-active:before:bg-[#D5DDE3]'
                      : 'cursor-default after:hidden'
                  )}
                  onPointerDown={isResizable ? event => handlePointerDown(event, index) : undefined}
                />
              </div>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

Splitter.Panel = Panel;

export { Splitter };
