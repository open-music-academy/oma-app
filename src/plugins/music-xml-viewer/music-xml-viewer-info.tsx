import * as z from 'zod';
import React from 'react';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.ts';
import MusicXmlViewerIcon from './music-xml-viewer-icon.tsx';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { DEFAULT_ZOOM_VALUE, MAX_ZOOM_VALUE, MIN_ZOOM_VALUE } from './constants.ts';
import { isInternalSourceType, couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import { validate } from '../../domain/validation.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';

const contentSchema = z.strictObject({
  sourceUrl: z.string(),
  zoom: z.number().min(MIN_ZOOM_VALUE).max(MAX_ZOOM_VALUE),
  width: z.number().min(0).max(100),
  caption: z.string()
});

export type MusicXmlViewerContent = z.infer<typeof contentSchema>;

class MusicXmlViewerInfo implements PluginInfo<MusicXmlViewerContent> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'music-xml-viewer';

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
    return t('musicXmlViewer:name');
  }

  getIcon() {
    return <MusicXmlViewerIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.other];
  }

  async resolveDisplayComponent() {
    return (await import('./music-xml-viewer-display.tsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./music-xml-viewer-editor.tsx')).default;
  }

  getDefaultContent(): MusicXmlViewerContent {
    return {
      sourceUrl: '',
      zoom: DEFAULT_ZOOM_VALUE,
      width: 100,
      caption: ''
    };
  }

  validateContent(content: unknown) {
    validate(content, contentSchema);
  }

  cloneContent(content: MusicXmlViewerContent) {
    return cloneDeep(content);
  }

  redactContent(content: MusicXmlViewerContent, targetRoomId: string | null) {
    const redactedContent = cloneDeep(content);

    redactedContent.caption = this.gfm.redactCdnResources(redactedContent.caption, (url: string) =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    if (!couldAccessUrlFromRoom(redactedContent.sourceUrl, targetRoomId)) {
      redactedContent.sourceUrl = '';
    }

    return redactedContent;
  }

  getCdnResources(content: MusicXmlViewerContent) {
    const cdnResources: string[] = [];

    cdnResources.push(...this.gfm.extractCdnResources(content.caption));

    if (isInternalSourceType({ url: content.sourceUrl })) {
      cdnResources.push(content.sourceUrl);
    }

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default MusicXmlViewerInfo;
