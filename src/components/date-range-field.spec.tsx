import type { Container } from '../common/di.ts';
// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DateRangeField } from './date-range-field.tsx';
import type { DateRange } from './date-range-field.tsx';
import { LocaleProvider } from './locale-context.tsx';
import { ContainerProvider } from './container-context.ts';
import ResourceManager from '../resources/resource-manager.ts';

// The JavaScript provider's inferred props allow no children
const TestLocaleProvider = LocaleProvider as React.ComponentType<{ value: string; children: React.ReactNode }>;

const resourceManager = new ResourceManager();
const container = { get: () => resourceManager } as unknown as Container;

const PLACEHOLDER: [string, string] = ['From date', 'Until date'];

// Radix measures the popover's arrow; jsdom has no ResizeObserver
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

describe('DateRangeField', () => {
  let element: HTMLDivElement;
  let root: Root;
  let changes: DateRange[];

  const render = async (props: Partial<React.ComponentProps<typeof DateRangeField>> = {}) => {
    await act(() =>
      root.render(
        <ContainerProvider value={container}>
          <TestLocaleProvider value="en">
            <DateRangeField placeholder={PLACEHOLDER} onChange={value => changes.push(value)} {...props} />
          </TestLocaleProvider>
        </ContainerProvider>
      )
    );
  };

  const half = (name: string) => element.querySelector(`button[aria-label="${name}"]`) as HTMLButtonElement;
  // The calendar opens in a portal; its day buttons carry the day in the en-US format
  const day = (date: string) => document.body.querySelector(`button[data-day="${date}"]`) as HTMLButtonElement | null;
  const click = (target: HTMLElement) => act(() => target.click());

  beforeEach(() => {
    // biome-ignore lint/suspicious/noExplicitAny: React's act environment flag has no type
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    globalThis.ResizeObserver = ResizeObserverStub;
    element = document.createElement('div');
    document.body.appendChild(element);
    root = createRoot(element);
    changes = [];
  });

  afterEach(async () => {
    await act(() => root.unmount());
    element.remove();
    // @ts-expect-error jsdom has none, see above
    delete globalThis.ResizeObserver;
    // biome-ignore lint/suspicious/noExplicitAny: React's act environment flag has no type
    delete (globalThis as any).IS_REACT_ACT_ENVIRONMENT;
  });

  it('shows the placeholders, or the dates in the application format', async () => {
    await render();
    expect(half('From date').textContent).toBe('From date');
    await render({ value: [new Date(2026, 11, 1), null] });
    expect(half('From date').textContent).toBe('12/01/2026');
    expect(half('Until date').textContent).toBe('Until date');
  });

  it('opens the "until" calendar after a start day is picked while the end is empty', async () => {
    await render({ value: [null, null] });
    await click(half('From date'));
    expect(half('From date').getAttribute('aria-expanded')).toBe('true');
    const today = new Date();
    await click(day(today.toLocaleDateString('en-US')) as HTMLButtonElement);
    expect(changes).toHaveLength(1);
    expect(changes[0][0]?.toDateString()).toBe(today.toDateString());
    expect(changes[0][1]).toBeNull();
    expect(half('Until date').getAttribute('aria-expanded')).toBe('true');
  });

  it('closes after a day is picked for the other end', async () => {
    await render({ value: [new Date(2026, 11, 1), new Date(2026, 11, 20)] });
    await click(half('Until date'));
    await click(day('12/24/2026') as HTMLButtonElement);
    expect(changes[0][0]?.toDateString()).toBe(new Date(2026, 11, 1).toDateString());
    expect(changes[0][1]?.toDateString()).toBe(new Date(2026, 11, 24).toDateString());
    expect(half('Until date').getAttribute('aria-expanded')).toBe('false');
    expect(day('12/24/2026')).toBeNull();
  });

  it('does not let the end come before the start, nor the start after the end', async () => {
    await render({ value: [new Date(2026, 11, 10), new Date(2026, 11, 20)] });
    await click(half('Until date'));
    expect(day('12/9/2026')?.disabled).toBe(true);
    expect(day('12/10/2026')?.disabled).toBe(false);
    await click(half('From date'));
    expect(day('12/20/2026')?.disabled).toBe(false);
    expect(day('12/21/2026')?.disabled).toBe(true);
  });

  it('disables the days that disabledDate names', async () => {
    const lastDay = new Date(2026, 11, 15);
    await render({ value: [new Date(2026, 11, 1), null], disabledDate: date => date > lastDay });
    await click(half('From date'));
    expect(day('12/15/2026')?.disabled).toBe(false);
    expect(day('12/16/2026')?.disabled).toBe(true);
  });

  it('clears both ends', async () => {
    await render({ allowClear: true, value: [new Date(2026, 11, 1), new Date(2026, 11, 2)] });
    await click(element.querySelector('button[aria-label="Clear"]') as HTMLButtonElement);
    expect(changes).toEqual([[null, null]]);
  });

  it('offers no clear button without a value, and opens no calendar when disabled', async () => {
    await render({ allowClear: true, disabled: true });
    expect(element.querySelector('button[aria-label="Clear"]')).toBeNull();
    await click(half('From date'));
    expect(day(new Date().toLocaleDateString('en-US'))).toBeNull();
  });
});
