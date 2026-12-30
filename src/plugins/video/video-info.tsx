import * as z from 'zod';
import React from 'react';
import VideoIcon from './video-icon.tsx';
import VideoDisplay from './video-display.tsx';
import cloneDeep from '../../utils/clone-deep.js';
import { MEDIA_ASPECT_RATIO, PLUGIN_GROUP } from '../../domain/constants.js';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { isInternalSourceType, couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import { validate } from '../../domain/validation.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';

const contentSchema = z.strictObject({
  sourceUrl: z.string(),
  copyrightNotice: z.string(),
  width: z.number().min(0).max(100),
  aspectRatio: z.enum(MEDIA_ASPECT_RATIO),
  posterImage: z.strictObject({
    sourceUrl: z.string()
  }),
  playbackRange: z.array(z.number().min(0).max(1)),
  initialVolume: z.number().min(0).max(1)
});

export type VideoContent = z.infer<typeof contentSchema>;

class VideoInfo implements PluginInfo<VideoContent> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'video';

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
    return t('video:name');
  }

  getIcon() {
    return <VideoIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.mostUsed, PLUGIN_GROUP.audioVideo];
  }

  async resolveDisplayComponent() {
    return await Promise.resolve(VideoDisplay);
  }

  async resolveEditorComponent() {
    return (await import('./video-editor.tsx')).default;
  }

  getDefaultContent(): VideoContent {
    return {
      sourceUrl: '',
      copyrightNotice: '',
      width: 100,
      aspectRatio: MEDIA_ASPECT_RATIO.sixteenToNine,
      posterImage: {
        sourceUrl: ''
      },
      playbackRange: [0, 1],
      initialVolume: 1
    };
  }

  validateContent(content: unknown) {
    validate(content, contentSchema);
  }

  cloneContent(content: VideoContent) {
    return cloneDeep(content);
  }

  redactContent(content: VideoContent, targetRoomId: string | null) {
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

    return redactedContent;
  }

  getCdnResources(content: VideoContent) {
    const cdnResources: string[] = [];

    cdnResources.push(...this.gfm.extractCdnResources(content.copyrightNotice));

    if (isInternalSourceType({ url: content.sourceUrl })) {
      cdnResources.push(content.sourceUrl);
    }

    if (isInternalSourceType({ url: content.posterImage.sourceUrl })) {
      cdnResources.push(content.posterImage.sourceUrl);
    }

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default VideoInfo;
