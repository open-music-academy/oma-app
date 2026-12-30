import * as z from 'zod';
import React from 'react';
import PdfViewerIcon from './pdf-viewer-icon.tsx';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { isInternalSourceType, couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import { validate } from '../../domain/validation.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';

const contentSchema = z.strictObject({
  sourceUrl: z.string(),
  initialPageNumber: z.number().min(1),
  showTextOverlay: z.boolean(),
  width: z.number().min(0).max(100),
  caption: z.string()
});

export type PdfViewerContent = z.infer<typeof contentSchema>;

class PdfViewerInfo implements PluginInfo<PdfViewerContent> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'pdf-viewer';

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
    return t('pdfViewer:name');
  }

  getIcon() {
    return <PdfViewerIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.textImage];
  }

  async resolveDisplayComponent() {
    return (await import('./pdf-viewer-display.tsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./pdf-viewer-editor.tsx')).default;
  }

  getDefaultContent(): PdfViewerContent {
    return {
      sourceUrl: '',
      initialPageNumber: 1,
      showTextOverlay: true,
      width: 100,
      caption: ''
    };
  }

  validateContent(content: unknown) {
    validate(content, contentSchema);
  }

  cloneContent(content: PdfViewerContent) {
    return cloneDeep(content);
  }

  redactContent(content: PdfViewerContent, targetRoomId: string | null) {
    const redactedContent = cloneDeep(content);

    redactedContent.caption = this.gfm.redactCdnResources(redactedContent.caption, (url: string) =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    if (!couldAccessUrlFromRoom(redactedContent.sourceUrl, targetRoomId)) {
      redactedContent.sourceUrl = '';
    }

    return redactedContent;
  }

  getCdnResources(content: PdfViewerContent) {
    const cdnResources: string[] = [];

    cdnResources.push(...this.gfm.extractCdnResources(content.caption));

    if (isInternalSourceType({ url: content.sourceUrl })) {
      cdnResources.push(content.sourceUrl);
    }

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default PdfViewerInfo;
