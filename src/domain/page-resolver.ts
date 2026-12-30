import type { ComponentType } from 'react';
import type { ServiceClass } from '../common/di.ts';
import { PAGE_NAME, type PageName } from './page-name.ts';

export interface ClientPreloader {
  preload(params: { initialState: unknown; request: unknown }): Promise<unknown>;
}

// The props of a page come from the server as page data; each page declares its own
// biome-ignore lint/suspicious/noExplicitAny: the pages have different props
export type PageComponent = ComponentType<any> & {
  // Loads what the page needs before it is hydrated
  clientPreloader?: ServiceClass<ClientPreloader>;
};

// Every page is a chunk of its own, which the browser loads only for that page. The files are named like the pages:
// the build finds the files to preload by that name (dev-tools/esbuild-plugin-page-files.js).
const pageImporters: Record<PageName, () => Promise<{ default: PageComponent }>> = {
  [PAGE_NAME.room]: () => import('../components/pages/room.tsx'),
  [PAGE_NAME.error]: () => import('../components/pages/error.jsx'),
  [PAGE_NAME.index]: () => import('../components/pages/index.jsx'),
  [PAGE_NAME.login]: () => import('../components/pages/login.jsx'),
  [PAGE_NAME.admin]: () => import('../components/pages/admin.jsx'),
  [PAGE_NAME.tests]: () => import('../components/pages/tests.tsx'),
  [PAGE_NAME.search]: () => import('../components/pages/search.jsx'),
  [PAGE_NAME.batches]: () => import('../components/pages/batches.jsx'),
  [PAGE_NAME.document]: () => import('../components/pages/document.tsx'),
  [PAGE_NAME.revision]: () => import('../components/pages/revision.jsx'),
  [PAGE_NAME.register]: () => import('../components/pages/register.jsx'),
  [PAGE_NAME.dashboard]: () => import('../components/pages/dashboard.tsx'),
  [PAGE_NAME.comparison]: () => import('../components/pages/comparison.jsx'),
  [PAGE_NAME.statistics]: () => import('../components/pages/statistics.jsx'),
  [PAGE_NAME.userProfile]: () => import('../components/pages/user-profile.tsx'),
  [PAGE_NAME.documentInput]: () => import('../components/pages/document-input.jsx'),
  [PAGE_NAME.resetPassword]: () => import('../components/pages/reset-password.jsx'),
  [PAGE_NAME.documentCategory]: () => import('../components/pages/document-category.jsx'),
  [PAGE_NAME.mediaLibraryItem]: () => import('../components/pages/media-library-item.jsx'),
  [PAGE_NAME.contentManagement]: () => import('../components/pages/content-management.jsx'),
  [PAGE_NAME.recentContributions]: () => import('../components/pages/recent-contributions.jsx'),
  [PAGE_NAME.browserNotSupported]: () => import('../components/pages/browser-not-supported.jsx'),
  [PAGE_NAME.connectExternalAccount]: () => import('../components/pages/connect-external-account.jsx'),
  [PAGE_NAME.roomMembershipConfirmation]: () => import('../components/pages/room-membership-confirmation.jsx')
};

const isPageName = (pageName: string): pageName is PageName => pageName in pageImporters;

export default class PageResolver {
  // null until pages are cached
  cache: Record<string, PageComponent> | null;

  constructor() {
    this.cache = null;
  }

  async getPageComponent(pageName: string) {
    if (!isPageName(pageName)) {
      throw new Error(`Invalid page name: '${pageName}'`);
    }

    return (await pageImporters[pageName]()).default;
  }

  getCachedPageComponent(pageName: string) {
    if (!this.cache) {
      throw new Error('Cached execution is only possible after prefilling the cache');
    }

    if (!(pageName in this.cache)) {
      throw new Error(`Invalid page name: '${pageName}'`);
    }

    return this.cache[pageName];
  }

  async _prefillCache(pageNames: string[]) {
    const getEntryFromPageName = async (pageName: string) => [pageName, await this.getPageComponent(pageName)] as const;
    const allEntries = await Promise.all(pageNames.map(pageName => getEntryFromPageName(pageName)));
    this.cache = Object.fromEntries(allEntries);
  }

  ensurePageIsCached(pageName: string) {
    return this._prefillCache([pageName]);
  }

  ensureAllPagesAreCached() {
    return this._prefillCache(Object.keys(pageImporters));
  }
}
