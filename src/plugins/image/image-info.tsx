import * as z from 'zod';
import React from 'react';
import ImageIcon from './image-icon.tsx';
import ImageDisplay from './image-display.tsx';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { EFFECT_TYPE, HOVER_OR_REVEAL_ACTION, ORIENTATION } from './constants.ts';
import { isInternalSourceType, couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import { createDefaultClipEffect, createDefaultHoverEffect, createDefaultRevealEffect } from './image-utils.ts';
import { validate } from '../../domain/validation.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';

const contentSchema = z.strictObject({
  sourceUrl: z.string(),
  copyrightNotice: z.string(),
  width: z.number().min(0).max(100),
  effectType: z.enum(EFFECT_TYPE),
  hoverEffect: z.strictObject({
    sourceUrl: z.string(),
    copyrightNotice: z.string(),
    hoverAction: z.enum(HOVER_OR_REVEAL_ACTION)
  }),
  revealEffect: z.strictObject({
    sourceUrl: z.string(),
    copyrightNotice: z.string(),
    revealAction: z.enum(HOVER_OR_REVEAL_ACTION),
    startPosition: z.number().min(0),
    orientation: z.enum(ORIENTATION)
  }),
  clipEffect: z.strictObject({
    region: z.strictObject({
      x: z.number().min(0),
      y: z.number().min(0),
      width: z.number().min(0),
      height: z.number().min(0)
    })
  })
});

export type ImageContent = z.infer<typeof contentSchema>;

class ImageInfo implements PluginInfo<ImageContent> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'image';

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
    return t('image:name');
  }

  getIcon() {
    return <ImageIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.mostUsed, PLUGIN_GROUP.textImage];
  }

  async resolveDisplayComponent() {
    return await Promise.resolve(ImageDisplay);
  }

  async resolveEditorComponent() {
    return (await import('./image-editor.tsx')).default;
  }

  getDefaultContent(): ImageContent {
    return {
      sourceUrl: '',
      copyrightNotice: '',
      width: 100,
      effectType: EFFECT_TYPE.none,
      hoverEffect: createDefaultHoverEffect(),
      revealEffect: createDefaultRevealEffect(),
      clipEffect: createDefaultClipEffect()
    };
  }

  validateContent(content: unknown) {
    validate(content, contentSchema);
  }

  cloneContent(content: ImageContent) {
    return cloneDeep(content);
  }

  redactContent(content: ImageContent, targetRoomId: string | null) {
    const redactedContent = cloneDeep(content);

    redactedContent.copyrightNotice = this.gfm.redactCdnResources(redactedContent.copyrightNotice, (url: string) =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    redactedContent.hoverEffect.copyrightNotice = this.gfm.redactCdnResources(
      redactedContent.hoverEffect.copyrightNotice,
      (url: string) => (couldAccessUrlFromRoom(url, targetRoomId) ? url : '')
    );
    redactedContent.revealEffect.copyrightNotice = this.gfm.redactCdnResources(
      redactedContent.revealEffect.copyrightNotice,
      (url: string) => (couldAccessUrlFromRoom(url, targetRoomId) ? url : '')
    );

    if (!couldAccessUrlFromRoom(redactedContent.sourceUrl, targetRoomId)) {
      redactedContent.sourceUrl = '';
    }

    if (!couldAccessUrlFromRoom(redactedContent.hoverEffect.sourceUrl, targetRoomId)) {
      redactedContent.hoverEffect.sourceUrl = '';
    }

    if (!couldAccessUrlFromRoom(redactedContent.revealEffect.sourceUrl, targetRoomId)) {
      redactedContent.revealEffect.sourceUrl = '';
    }

    return redactedContent;
  }

  getCdnResources(content: ImageContent) {
    const cdnResources: string[] = [];

    cdnResources.push(...this.gfm.extractCdnResources(content.copyrightNotice));
    cdnResources.push(...this.gfm.extractCdnResources(content.hoverEffect.copyrightNotice));
    cdnResources.push(...this.gfm.extractCdnResources(content.revealEffect.copyrightNotice));

    if (isInternalSourceType({ url: content.sourceUrl })) {
      cdnResources.push(content.sourceUrl);
    }
    if (isInternalSourceType({ url: content.hoverEffect.sourceUrl })) {
      cdnResources.push(content.hoverEffect.sourceUrl);
    }
    if (isInternalSourceType({ url: content.revealEffect.sourceUrl })) {
      cdnResources.push(content.revealEffect.sourceUrl);
    }
    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default ImageInfo;
