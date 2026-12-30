import React from 'react';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.ts';
import MultitrackMediaIcon from './combined-multitrack-media-icon.tsx';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { isInternalSourceType, couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import { createDefaultContent, validateContent } from './combined-multitrack-media-utils.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';
import type { CombinedMultitrackMediaContent } from './combined-multitrack-media-utils.ts';

class CombinedMultitrackMediaInfo implements PluginInfo<CombinedMultitrackMediaContent> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'combined-multitrack-media';

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
    return t('combinedMultitrackMedia:name');
  }

  getIcon() {
    return <MultitrackMediaIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.audioVideo];
  }

  async resolveDisplayComponent() {
    return (await import('./combined-multitrack-media-display.tsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./combined-multitrack-media-editor.tsx')).default;
  }

  getDefaultContent(t: TFunction): CombinedMultitrackMediaContent {
    return createDefaultContent(t);
  }

  validateContent(content: unknown) {
    validateContent(content);
  }

  cloneContent(content: CombinedMultitrackMediaContent) {
    return cloneDeep(content);
  }

  redactContent(content: CombinedMultitrackMediaContent, targetRoomId: string | null) {
    const redactedContent = cloneDeep(content);

    redactedContent.note = this.gfm.redactCdnResources(redactedContent.note, (url: string) =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    redactedContent.player1.track.copyrightNotice = this.gfm.redactCdnResources(
      redactedContent.player1.track.copyrightNotice,
      (url: string) => (couldAccessUrlFromRoom(url, targetRoomId) ? url : '')
    );

    if (!couldAccessUrlFromRoom(redactedContent.player1.track.sourceUrl, targetRoomId)) {
      redactedContent.player1.track.sourceUrl = '';
    }

    if (!couldAccessUrlFromRoom(redactedContent.player1.posterImage.sourceUrl, targetRoomId)) {
      redactedContent.player1.posterImage.sourceUrl = '';
    }

    redactedContent.player2.tracks.forEach(track => {
      track.copyrightNotice = this.gfm.redactCdnResources(track.copyrightNotice, (url: string) =>
        couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
      );

      if (!couldAccessUrlFromRoom(track.sourceUrl, targetRoomId)) {
        track.sourceUrl = '';
      }
    });

    return redactedContent;
  }

  getCdnResources(content: CombinedMultitrackMediaContent) {
    const cdnResources: string[] = [];

    cdnResources.push(...this.gfm.extractCdnResources(content.note));
    cdnResources.push(...this.gfm.extractCdnResources(content.player1.track.copyrightNotice));

    if (isInternalSourceType({ url: content.player1.track.sourceUrl })) {
      cdnResources.push(content.player1.track.sourceUrl);
    }

    if (isInternalSourceType({ url: content.player1.posterImage.sourceUrl })) {
      cdnResources.push(content.player1.posterImage.sourceUrl);
    }

    content.player2.tracks.forEach(track => {
      cdnResources.push(...this.gfm.extractCdnResources(track.copyrightNotice));

      if (isInternalSourceType({ url: track.sourceUrl })) {
        cdnResources.push(track.sourceUrl);
      }
    });

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default CombinedMultitrackMediaInfo;
