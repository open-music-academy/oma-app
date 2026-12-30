// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import LazyMediaPlayer from './lazy-media-player.tsx';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Root } from 'react-dom/client';

vi.mock('./media-player.tsx', () => ({
  default: ({ sourceUrl }: { sourceUrl: string }) => <div>player of {sourceUrl}</div>
}));

describe('LazyMediaPlayer', () => {
  let root: Root;
  let container: HTMLElement;

  const player = <LazyMediaPlayer placeholder={<div>placeholder</div>} sourceUrl="a.mp3" />;

  beforeEach(() => {
    // biome-ignore lint/suspicious/noExplicitAny: React's act environment flag has no type
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  it('shows the placeholder until the player is loaded, and on the server', async () => {
    expect(renderToString(player)).toContain('placeholder');
    act(() => root.render(player));
    expect(container.textContent).toBe('placeholder');
    await act(() => vi.dynamicImportSettled());
    expect(container.textContent).toBe('player of a.mp3');
  });
});
