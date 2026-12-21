// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { FileButton } from './file-button.tsx';
import { UploadList } from './upload-list.tsx';

describe('FileButton and UploadList', () => {
  let element: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    // biome-ignore lint/suspicious/noExplicitAny: React's act environment flag has no type
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    element = document.createElement('div');
    document.body.appendChild(element);
    root = createRoot(element);
  });

  afterEach(async () => {
    await act(() => root.unmount());
    element.remove();
    // biome-ignore lint/suspicious/noExplicitAny: React's act environment flag has no type
    delete (globalThis as any).IS_REACT_ACT_ENVIRONMENT;
  });

  describe('FileButton', () => {
    it('opens the file chooser of its hidden input', async () => {
      await act(() =>
        root.render(
          <FileButton accept=".css" onFiles={() => {}}>
            CSS
          </FileButton>
        )
      );
      const input = element.querySelector('input[type="file"]') as HTMLInputElement;
      expect(input.hidden).toBe(true);
      expect(input.accept).toBe('.css');
      let chooserOpened = false;
      input.addEventListener('click', () => {
        chooserOpened = true;
      });
      await act(() => (element.querySelector('button') as HTMLButtonElement).click());
      expect(chooserOpened).toBe(true);
    });

    it('hands over the chosen files and lets the same file be chosen again', async () => {
      const chosen: File[][] = [];
      await act(() => root.render(<FileButton onFiles={files => chosen.push(files)}>File</FileButton>));
      const input = element.querySelector('input[type="file"]') as HTMLInputElement;
      const file = new File(['<p>E2E</p>'], 'page.html', { type: 'text/html' });
      Object.defineProperty(input, 'files', { value: [file], configurable: true });
      await act(() => input.dispatchEvent(new Event('change', { bubbles: true })));
      expect(chosen).toEqual([[file]]);
      expect(input.value).toBe('');
    });
  });

  describe('UploadList', () => {
    const items = [
      { key: 'a', name: 'score.png', url: 'https://cdn.example/score.png', isImage: true },
      { key: 'b', name: 'analysis.pdf', url: 'https://cdn.example/analysis.pdf' }
    ];

    it('lists the files with a thumbnail or a file icon and links to them', async () => {
      await act(() => root.render(<UploadList items={items} />));
      const rows = [...element.querySelectorAll('li')];
      expect(rows.map(row => row.textContent)).toEqual(['score.png', 'analysis.pdf']);
      expect(rows[0].querySelector('img')?.getAttribute('src')).toBe('https://cdn.example/score.png');
      expect(rows[1].querySelector('img')).toBeNull();
      const nameLink = rows[1].querySelector('a[title="analysis.pdf"]') as HTMLAnchorElement;
      expect(nameLink.href).toBe('https://cdn.example/analysis.pdf');
      expect(nameLink.target).toBe('_blank');
    });

    it('removes a file, unless the list is disabled', async () => {
      const removed: string[] = [];
      await act(() => root.render(<UploadList items={items} onRemove={key => removed.push(key)} />));
      await act(() => (element.querySelectorAll('li button')[1] as HTMLButtonElement).click());
      expect(removed).toEqual(['b']);
      await act(() => root.render(<UploadList disabled items={items} />));
      expect(element.querySelectorAll('li button')).toHaveLength(0);
    });

    it('renders nothing without files', async () => {
      await act(() => root.render(<UploadList items={[]} />));
      expect(element.innerHTML).toBe('');
    });
  });
});
