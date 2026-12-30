import type { Container } from '../../../common/di.ts';
// @vitest-environment jsdom
import fs from 'node:fs';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { appPaths } from '../../../utils/app-paths.ts';
import { LocaleProvider } from '../../locale-context.tsx';
import { ContainerProvider } from '../../container-context.ts';
import ResourceManager from '../../../resources/resource-manager.ts';
import { TooltipProvider } from '../../ui/tooltip.tsx';
import { TESTS_GROUPS } from './entries.ts';

// The tests page is never part of the e2e suite (it is served in development only), so this renders each tab once,
// with the real translations, to notice a sample that no longer renders. The widgets need the application's services
// and are left out.
const GROUPS_WITHOUT_SERVICES = TESTS_GROUPS.filter(group => group.title !== 'Widgets');

// The JavaScript provider's inferred props allow no children
const TestLocaleProvider = LocaleProvider as React.ComponentType<{ value: string; children: React.ReactNode }>;

const resourceManager = new ResourceManager();
resourceManager.setResourcesFromTranslations([JSON.parse(fs.readFileSync(appPaths.resourcesFile, 'utf8'))]);
const container = { get: () => resourceManager } as unknown as Container;

// Radix measures some parts; jsdom has no ResizeObserver
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

describe('tests page entries', () => {
  let element: HTMLDivElement;
  let root: Root;
  let errors: unknown[];

  beforeEach(() => {
    // biome-ignore lint/suspicious/noExplicitAny: React's act environment flag has no type
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    globalThis.ResizeObserver = ResizeObserverStub;
    element = document.createElement('div');
    document.body.appendChild(element);
    errors = [];
    root = createRoot(element, {
      onUncaughtError: error => errors.push(error),
      onCaughtError: error => errors.push(error)
    });
  });

  afterEach(async () => {
    await act(() => root.unmount());
    element.remove();
  });

  it('have unique keys', () => {
    const keys = TESTS_GROUPS.flatMap(group => group.entries.map(entry => entry.key));
    expect(new Set(keys).size).toBe(keys.length);
  });

  const cases = ['en', 'de'].flatMap(uiLanguage =>
    GROUPS_WITHOUT_SERVICES.flatMap(group =>
      group.entries.map(entry => ({ name: `${group.title} / ${entry.key} (${uiLanguage})`, uiLanguage, entry }))
    )
  );

  it.each(cases)('renders $name', async ({ uiLanguage, entry: { Component } }) => {
    await act(() =>
      root.render(
        <ContainerProvider value={container}>
          <TestLocaleProvider value={uiLanguage}>
            <TooltipProvider>
              <Component />
            </TooltipProvider>
          </TestLocaleProvider>
        </ContainerProvider>
      )
    );
    expect(errors).toEqual([]);
    expect(element.textContent).not.toBe('');
  });
});
