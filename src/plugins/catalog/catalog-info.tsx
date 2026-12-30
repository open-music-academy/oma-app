import React from 'react';
import CatalogIcon from './catalog-icon.tsx';
import cloneDeep from '../../utils/clone-deep.js';
import CatalogDisplay from './catalog-display.tsx';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import { createDefaultContent, validateContent } from './catalog-utils.ts';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { isInternalSourceType, couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';
import type { CatalogContent } from './catalog-utils.ts';

export default class Catalog implements PluginInfo<CatalogContent> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'catalog';

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
    return t('catalog:name');
  }

  getIcon() {
    return <CatalogIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.textImage];
  }

  async resolveDisplayComponent() {
    return await Promise.resolve(CatalogDisplay);
  }

  async resolveEditorComponent() {
    return (await import('./catalog-editor.tsx')).default;
  }

  getDefaultContent(): CatalogContent {
    return createDefaultContent();
  }

  validateContent(content: unknown) {
    validateContent(content);
  }

  cloneContent(content: CatalogContent) {
    return cloneDeep(content);
  }

  redactContent(content: CatalogContent, targetRoomId: string | null) {
    const redactedContent = cloneDeep(content);

    redactedContent.title = this.gfm.redactCdnResources(redactedContent.title, (url: string) =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    for (const item of redactedContent.items) {
      item.title = this.gfm.redactCdnResources(item.title, (url: string) =>
        couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
      );
      item.link.description = this.gfm.redactCdnResources(item.link.description, (url: string) =>
        couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
      );

      if (!couldAccessUrlFromRoom(item.image.sourceUrl, targetRoomId)) {
        item.image.sourceUrl = '';
      }
      if (!couldAccessUrlFromRoom(item.link.sourceUrl, targetRoomId)) {
        item.link.sourceUrl = '';
      }
    }

    return redactedContent;
  }

  getCdnResources(content: CatalogContent) {
    const cdnResources: string[] = [];

    cdnResources.push(...this.gfm.extractCdnResources(content.title));

    for (const item of content.items) {
      cdnResources.push(...this.gfm.extractCdnResources(item.title));
      cdnResources.push(...this.gfm.extractCdnResources(item.link.description));

      if (isInternalSourceType({ url: item.image.sourceUrl })) {
        cdnResources.push(item.image.sourceUrl);
      }
      if (isInternalSourceType({ url: item.link.sourceUrl })) {
        cdnResources.push(item.link.sourceUrl);
      }
    }

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}
