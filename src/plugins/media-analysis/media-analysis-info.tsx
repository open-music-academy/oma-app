import React from 'react';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import MediaAnalysisIcon from './media-analysis-icon.tsx';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { createDefaultContent, validateContent } from './media-analysis-utils.ts';
import { isInternalSourceType, couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';
import type { MediaAnalysisContent } from './media-analysis-utils.ts';

class MediaAnalysisInfo implements PluginInfo<MediaAnalysisContent> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'media-analysis';

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
    return t('mediaAnalysis:name');
  }

  getIcon() {
    return <MediaAnalysisIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.audioVideo];
  }

  async resolveDisplayComponent() {
    return (await import('./media-analysis-display.tsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./media-analysis-editor.tsx')).default;
  }

  getDefaultContent(): MediaAnalysisContent {
    return createDefaultContent();
  }

  validateContent(content: unknown) {
    validateContent(content);
  }

  cloneContent(content: MediaAnalysisContent) {
    return cloneDeep(content);
  }

  redactContent(content: MediaAnalysisContent, targetRoomId: string | null) {
    const redactedContent = cloneDeep(content);

    redactedContent.copyrightNotice = this.gfm.redactCdnResources(redactedContent.copyrightNotice, (url: string) =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    if (!couldAccessUrlFromRoom(redactedContent.sourceUrl, targetRoomId)) {
      redactedContent.sourceUrl = '';
    }

    if (!couldAccessUrlFromRoom(redactedContent.posterImage.sourceUrl, targetRoomId)) {
      redactedContent.posterImage.sourceUrl = '';
    }

    for (const chapter of redactedContent.chapters) {
      chapter.text = this.gfm.redactCdnResources(chapter.text, (url: string) =>
        couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
      );
    }

    return redactedContent;
  }

  getCdnResources(content: MediaAnalysisContent) {
    const cdnResources: string[] = [];

    cdnResources.push(...this.gfm.extractCdnResources(content.copyrightNotice));

    if (isInternalSourceType({ url: content.sourceUrl })) {
      cdnResources.push(content.sourceUrl);
    }

    if (isInternalSourceType({ url: content.posterImage.sourceUrl })) {
      cdnResources.push(content.posterImage.sourceUrl);
    }

    for (const chapter of content.chapters) {
      cdnResources.push(...this.gfm.extractCdnResources(chapter.text));
    }

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default MediaAnalysisInfo;
