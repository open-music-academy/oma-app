// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { createLazyDialog } from './lazy-dialog.tsx';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Root } from 'react-dom/client';

type Props = { isOpen: boolean; mode?: string; onClose: () => void };

describe('createLazyDialog', () => {
  let root: Root;
  let renderedStates: boolean[];
  let renderedModes: (string | undefined)[];

  function Dialog({ isOpen, mode }: Props) {
    renderedStates.push(isOpen);
    renderedModes.push(mode);
    return <div>{isOpen ? 'open' : 'closed'}</div>;
  }

  beforeEach(() => {
    // biome-ignore lint/suspicious/noExplicitAny: React's act environment flag has no type
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    renderedStates = [];
    renderedModes = [];
    root = createRoot(document.createElement('div'));
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  it('loads the dialog only when it is opened, and only once', async () => {
    const importDialog = vi.fn(() => Promise.resolve(Dialog));
    const LazyDialog = createLazyDialog<Props>(importDialog);
    await act(async () => root.render(<LazyDialog isOpen={false} onClose={() => {}} />));
    expect(importDialog).not.toHaveBeenCalled();
    await act(async () => root.render(<LazyDialog isOpen onClose={() => {}} />));
    await act(async () => root.render(<LazyDialog isOpen={false} onClose={() => {}} />));
    await act(async () => root.render(<LazyDialog isOpen onClose={() => {}} />));
    expect(importDialog).toHaveBeenCalledOnce();
    expect(renderedStates.at(-1)).toBe(true);
  });

  it('mounts the dialog with its closed props before it opens it', async () => {
    const LazyDialog = createLazyDialog<Props>(() => Promise.resolve(Dialog));
    await act(async () => root.render(<LazyDialog isOpen={false} mode="update" onClose={() => {}} />));
    await act(async () => root.render(<LazyDialog isOpen mode="clone" onClose={() => {}} />));
    expect([renderedStates[0], renderedModes[0]]).toEqual([false, 'update']);
    expect([renderedStates.at(-1), renderedModes.at(-1)]).toEqual([true, 'clone']);
  });
});
