import * as z from 'zod';
import React from 'react';
import { IMAGE_POSITION } from './constants.ts';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import MarkdownWithImageIcon from './markdown-with-image-icon.tsx';
import MarkdownWithImageDisplay from './markdown-with-image-display.tsx';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { couldAccessUrlFromRoom, isInternalSourceType } from '../../utils/source-utils.ts';
import { validate } from '../../domain/validation.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';

const contentSchema = z.strictObject({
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

export type MarkdownWithImageContent = z.infer<typeof contentSchema>;

class MarkdownWithImageInfo implements PluginInfo<MarkdownWithImageContent> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'markdown-with-image';

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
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
    return (await import('./markdown-with-image-editor.tsx')).default;
  }

  getDefaultContent(): MarkdownWithImageContent {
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

  validateContent(content: unknown) {
    validate(content, contentSchema);
  }

  cloneContent(content: MarkdownWithImageContent) {
    return cloneDeep(content);
  }

  redactContent(content: MarkdownWithImageContent, targetRoomId: string | null) {
    const redactedContent = cloneDeep(content);

    redactedContent.text = this.gfm.redactCdnResources(redactedContent.text, (url: string) =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    redactedContent.image.copyrightNotice = this.gfm.redactCdnResources(
      redactedContent.image.copyrightNotice,
      (url: string) => (couldAccessUrlFromRoom(url, targetRoomId) ? url : '')
    );

    if (!couldAccessUrlFromRoom(redactedContent.image.sourceUrl, targetRoomId)) {
      redactedContent.image.sourceUrl = '';
    }

    return redactedContent;
  }

  getCdnResources(content: MarkdownWithImageContent) {
    const cdnResources: string[] = [];

    cdnResources.push(...this.gfm.extractCdnResources(content.text));
    cdnResources.push(...this.gfm.extractCdnResources(content.image.copyrightNotice));

    if (isInternalSourceType({ url: content.image.sourceUrl })) {
      cdnResources.push(content.image.sourceUrl);
    }

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default MarkdownWithImageInfo;
