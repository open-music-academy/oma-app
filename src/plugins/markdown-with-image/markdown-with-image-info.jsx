import * as z from 'zod';
import React from 'react';
import { IMAGE_POSITION } from './constants.js';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import MarkdownWithImageIcon from './markdown-with-image-icon.jsx';
import MarkdownWithImageDisplay from './markdown-with-image-display.jsx';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { couldAccessUrlFromRoom, isInternalSourceType } from '../../utils/source-utils.js';
import { validate } from '../../domain/validation.ts';

class MarkdownWithImageInfo {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'markdown-with-image';

  constructor(gfm) {
    this.gfm = gfm;
  }

  getDisplayName(t) {
    return t('markdownWithImage:name');
  }

  getIcon() {
    return <MarkdownWithImageIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.mostUsed, PLUGIN_GROUP.textImage];
  }

  async resolveDisplayComponent() {
    return await Promise.resolve(MarkdownWithImageDisplay);
  }

  async resolveEditorComponent() {
    return (await import('./markdown-with-image-editor.jsx')).default;
  }

  getDefaultContent() {
    return {
      text: '',
      textOffsetInEm: 0,
      width: 100,
      image: {
        sourceUrl: '',
        width: 50,
        position: IMAGE_POSITION.left,
        copyrightNotice: ''
      }
    };
  }

  validateContent(content) {
    const schema = z.strictObject({
      text: z.string(),
      textOffsetInEm: z.number().min(0).max(2),
      width: z.number().min(0).max(100),
      image: z.strictObject({
        sourceUrl: z.string(),
        width: z.number().min(0).max(100),
        position: z.enum(IMAGE_POSITION),
        copyrightNotice: z.string()
      })
    });

    validate(content, schema);
  }

  cloneContent(content) {
    return cloneDeep(content);
  }

  redactContent(content, targetRoomId) {
    const redactedContent = cloneDeep(content);

    redactedContent.text = this.gfm.redactCdnResources(redactedContent.text, url =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    redactedContent.image.copyrightNotice = this.gfm.redactCdnResources(redactedContent.image.copyrightNotice, url =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    if (!couldAccessUrlFromRoom(redactedContent.image.sourceUrl, targetRoomId)) {
      redactedContent.image.sourceUrl = '';
    }

    return redactedContent;
  }

  getCdnResources(content) {
    const cdnResources = [];

    cdnResources.push(...this.gfm.extractCdnResources(content.text));
    cdnResources.push(...this.gfm.extractCdnResources(content.image.copyrightNotice));

    if (isInternalSourceType({ url: content.image.sourceUrl })) {
      cdnResources.push(content.image.sourceUrl);
    }

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default MarkdownWithImageInfo;
