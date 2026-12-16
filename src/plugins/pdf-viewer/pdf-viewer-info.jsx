import * as z from 'zod';
import React from 'react';
import PdfViewerIcon from './pdf-viewer-icon.jsx';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { isInternalSourceType, couldAccessUrlFromRoom } from '../../utils/source-utils.js';
import { validate } from '../../domain/validation.ts';

class PdfViewerInfo {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'pdf-viewer';

  constructor(gfm) {
    this.gfm = gfm;
  }

  getDisplayName(t) {
    return t('pdfViewer:name');
  }

  getIcon() {
    return <PdfViewerIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.textImage];
  }

  async resolveDisplayComponent() {
    return (await import('./pdf-viewer-display.jsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./pdf-viewer-editor.jsx')).default;
  }

  getDefaultContent() {
    return {
      sourceUrl: '',
      initialPageNumber: 1,
      showTextOverlay: true,
      width: 100,
      caption: ''
    };
  }

  validateContent(content) {
    const schema = z.strictObject({
      sourceUrl: z.string(),
      initialPageNumber: z.number().min(1),
      showTextOverlay: z.boolean(),
      width: z.number().min(0).max(100),
      caption: z.string()
    });

    validate(content, schema);
  }

  cloneContent(content) {
    return cloneDeep(content);
  }

  redactContent(content, targetRoomId) {
    const redactedContent = cloneDeep(content);

    redactedContent.caption = this.gfm.redactCdnResources(redactedContent.caption, url =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    if (!couldAccessUrlFromRoom(redactedContent.sourceUrl, targetRoomId)) {
      redactedContent.sourceUrl = '';
    }

    return redactedContent;
  }

  getCdnResources(content) {
    const cdnResources = [];

    cdnResources.push(...this.gfm.extractCdnResources(content.caption));

    if (isInternalSourceType({ url: content.sourceUrl })) {
      cdnResources.push(content.sourceUrl);
    }

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default PdfViewerInfo;
