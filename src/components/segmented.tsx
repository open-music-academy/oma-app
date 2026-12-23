import { cn } from 'cn';
import React, { useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Tabs, TabsList, TabsTrigger } from './ui/tabs.tsx';

/*
 * A segmented control with the props of antd's Segmented that the application uses (Phase 5, step 11): a row of
 * options on a gray track, the chosen one on white. Since the Phase 5a fixes it is shadcn/ui's tab strip (the
 * "segmented" variant of ui/tabs.tsx, without panels; the arrow keys move the choice), decided by the user. As in
 * antd, a white thumb slides from the old choice to the new one; it is measured from the chosen tab, and until then
 * (server rendering) the tab draws its own background. Without motion (prefers-reduced-motion) it jumps. The parts
 * are marked with data-slot (segmented, segmented-item, segmented-thumb) for the application's styles; the chosen
 * item has data-state="active".
 */

type SegmentedOption = { label?: ReactNode; value: string | number; disabled?: boolean } | string | number;

type SegmentedProps = {
  options: SegmentedOption[];
  value?: string | number;
  onChange?: (value: string | number) => void;
  className?: string;
};

type Thumb = { left: number; width: number };

function normalize(option: SegmentedOption) {
  return typeof option === 'object' ? option : { label: String(option), value: option, disabled: false };
}

function Segmented({ options, value, onChange, className }: SegmentedProps) {
  const listRef = useRef<HTMLDivElement | null>(null);
  const [thumb, setThumb] = useState<Thumb | null>(null);
  const normalizedOptions = options.map(normalize);
  // Radix' tabs have string values; the options may have numbers
  const activeKey = value === undefined ? '' : String(value);
  // The callers create their options on every render: the thumb is measured again when the values change
  const optionKeys = normalizedOptions.map(option => String(option.value)).join('\n');

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) {
      return undefined;
    }
    const measure = () => {
      const active = list.querySelector<HTMLElement>('[data-slot="segmented-item"][data-state="active"]');
      const next = active ? { left: active.offsetLeft, width: active.offsetWidth } : null;
      setThumb(previous =>
        previous && next && previous.left === next.left && previous.width === next.width ? previous : next
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, [activeKey, optionKeys]);

  const handleValueChange = (key: string) => {
    const option = normalizedOptions.find(item => String(item.value) === key);
    if (option) {
      onChange?.(option.value);
    }
  };

  return (
    <Tabs
      data-slot="segmented"
      value={activeKey}
      onValueChange={handleValueChange}
      className={cn('inline-flex max-w-full', className)}
    >
      <TabsList ref={listRef} variant="segmented" aria-label="segmented control" className="relative max-w-full">
        {!!thumb && (
          <span
            aria-hidden="true"
            data-slot="segmented-thumb"
            className="pointer-events-none absolute start-0 top-[3px] bottom-[3px] rounded-md bg-background shadow-sm transition-[translate,width] duration-300 ease-in-out motion-reduce:transition-none"
            style={{ translate: `${thumb.left}px 0`, width: thumb.width }}
          />
        )}
        {normalizedOptions.map(option => (
          <TabsTrigger
            key={String(option.value)}
            data-slot="segmented-item"
            value={String(option.value)}
            disabled={option.disabled}
            // On the thumb, the chosen tab has no background and shadow of its own
            className={cn('z-1', !!thumb && 'data-active:bg-transparent! data-active:shadow-none!')}
          >
            {option.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}

export { Segmented };
