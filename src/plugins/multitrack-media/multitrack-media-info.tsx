import React from 'react';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import MultitrackMediaIcon from './multitrack-media-icon.tsx';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { createDefaultContent, validateContent } from './multitrack-media-utils.ts';
import { isInternalSourceType, couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';
import type { MultitrackMediaContent } from './multitrack-media-utils.ts';

class MultitrackMediaInfo implements PluginInfo<MultitrackMediaContent> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'multitrack-media';

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
    return t('multitrackMedia:name');
  }

  getIcon() {
    return <MultitrackMediaIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.audioVideo];
  }

  async resolveDisplayComponent() {
    return (await import('./multitrack-media-display.tsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./multitrack-media-editor.tsx')).default;
  }

  getDefaultContent(t: TFunction): MultitrackMediaContent {
    return createDefaultContent(t);
  }

  validateContent(content: unknown) {
    validateContent(content);
  }

  cloneContent(content: MultitrackMediaContent) {
    return cloneDeep(content);
  }

  redactContent(content: MultitrackMediaContent, targetRoomId: string | null) {
    const redactedContent = cloneDeep(content);

    redactedContent.tracks.forEach(track => {
      track.copyrightNotice = this.gfm.redactCdnResources(track.copyrightNotice, (url: string) =>
        couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
      );

      if (!couldAccessUrlFromRoom(track.sourceUrl, targetRoomId)) {
        track.sourceUrl = '';
      }
    });

    if (!couldAccessUrlFromRoom(redactedContent.posterImage.sourceUrl, targetRoomId)) {
      redactedContent.posterImage.sourceUrl = '';
    }

    return redactedContent;
  }

  getCdnResources(content: MultitrackMediaContent) {
    const cdnResources: string[] = [];

    content.tracks.forEach(track => {
      cdnResources.push(...this.gfm.extractCdnResources(track.copyrightNotice));

      if (isInternalSourceType({ url: track.sourceUrl })) {
        cdnResources.push(track.sourceUrl);
      }
    });

    if (isInternalSourceType({ url: content.posterImage.sourceUrl })) {
      cdnResources.push(content.posterImage.sourceUrl);
    }

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default MultitrackMediaInfo;
