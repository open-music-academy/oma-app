import * as z from 'zod';
import React from 'react';
import ImageIcon from './image-icon.jsx';
import ImageDisplay from './image-display.jsx';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { EFFECT_TYPE, HOVER_OR_REVEAL_ACTION, ORIENTATION } from './constants.js';
import { isInternalSourceType, couldAccessUrlFromRoom } from '../../utils/source-utils.js';
import { createDefaultClipEffect, createDefaultHoverEffect, createDefaultRevealEffect } from './image-utils.js';
import { validate } from '../../domain/validation.ts';

class ImageInfo {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'image';

  constructor(gfm) {
    this.gfm = gfm;
  }

  getDisplayName(t) {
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
    return (await import('./image-editor.jsx')).default;
  }

  getDefaultContent() {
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

  validateContent(content) {
    const schema = z.strictObject({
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

    validate(content, schema);
  }

  cloneContent(content) {
    return cloneDeep(content);
  }

  redactContent(content, targetRoomId) {
    const redactedContent = cloneDeep(content);

    redactedContent.copyrightNotice = this.gfm.redactCdnResources(redactedContent.copyrightNotice, url =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    redactedContent.hoverEffect.copyrightNotice = this.gfm.redactCdnResources(
      redactedContent.hoverEffect.copyrightNotice,
      url => (couldAccessUrlFromRoom(url, targetRoomId) ? url : '')
    );
    redactedContent.revealEffect.copyrightNotice = this.gfm.redactCdnResources(
      redactedContent.revealEffect.copyrightNotice,
      url => (couldAccessUrlFromRoom(url, targetRoomId) ? url : '')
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

  getCdnResources(content) {
    const cdnResources = [];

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
