import * as z from 'zod';
import React from 'react';
import cloneDeep from '../../utils/clone-deep.ts';
import WhiteboardIcon from './whiteboard-icon.tsx';
import { OPTIMAL_VIEWPORT_WIDTH_FACTOR } from './constants.ts';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.ts';
import { EXTENDED_ASPECT_RATIO, PLUGIN_GROUP } from '../../domain/constants.ts';
import { couldAccessUrlFromRoom, isInternalSourceType } from '../../utils/source-utils.ts';
import { validate } from '../../domain/validation.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';
import type { WhiteboardInputData } from './whiteboard-display.tsx';

const contentSchema = z.strictObject({
  label: z.string(),
  width: z.int().min(0).max(100),
  viewportWidth: z.number().min(0).max(1000),
  aspectRatio: z.enum(EXTENDED_ASPECT_RATIO),
  image: z.strictObject({
    sourceUrl: z.string(),
    copyrightNotice: z.string()
  }),
  isBorderVisible: z.boolean()
});

export type WhiteboardContent = z.infer<typeof contentSchema>;

class WhiteboardInfo implements PluginInfo<WhiteboardContent, WhiteboardInputData> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'whiteboard';

  allowsInput = true;

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
    return t('whiteboard:name');
  }

  getIcon() {
    return <WhiteboardIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.userInput];
  }

  async resolveDisplayComponent() {
    return (await import('./whiteboard-display.tsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./whiteboard-editor.tsx')).default;
  }

  getDefaultContent(): WhiteboardContent {
    const defaultWidth = 100;
    return {
      label: '',
      width: defaultWidth,
      viewportWidth: defaultWidth * OPTIMAL_VIEWPORT_WIDTH_FACTOR,
      aspectRatio: EXTENDED_ASPECT_RATIO.sixteenToNine,
      image: {
        sourceUrl: '',
        copyrightNotice: ''
      },
      isBorderVisible: true
    };
  }

  validateContent(content: unknown) {
    validate(content, contentSchema);
  }

  cloneContent(content: WhiteboardContent) {
    return cloneDeep(content);
  }

  redactContent(content: WhiteboardContent, targetRoomId: string | null) {
    const redactedContent = cloneDeep(content);

    redactedContent.label = this.gfm.redactCdnResources(redactedContent.label, (url: string) =>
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

  getCdnResources(content: WhiteboardContent) {
    const cdnResources: string[] = [];

    cdnResources.push(...this.gfm.extractCdnResources(content.label));
    cdnResources.push(...this.gfm.extractCdnResources(content.image.copyrightNotice));

    if (isInternalSourceType({ url: content.image.sourceUrl })) {
      cdnResources.push(content.image.sourceUrl);
    }

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default WhiteboardInfo;
