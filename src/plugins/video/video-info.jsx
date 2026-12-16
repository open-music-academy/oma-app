import * as z from 'zod';
import React from 'react';
import VideoIcon from './video-icon.jsx';
import VideoDisplay from './video-display.jsx';
import cloneDeep from '../../utils/clone-deep.js';
import { MEDIA_ASPECT_RATIO, PLUGIN_GROUP } from '../../domain/constants.js';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { isInternalSourceType, couldAccessUrlFromRoom } from '../../utils/source-utils.js';
import { validate } from '../../domain/validation.ts';

class VideoInfo {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'video';

  constructor(gfm) {
    this.gfm = gfm;
  }

  getDisplayName(t) {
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
    return (await import('./video-editor.jsx')).default;
  }

  getDefaultContent() {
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

  validateContent(content) {
    const schema = z.strictObject({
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

    if (!couldAccessUrlFromRoom(redactedContent.sourceUrl, targetRoomId)) {
      redactedContent.sourceUrl = '';
    }

    if (!couldAccessUrlFromRoom(redactedContent.posterImage.sourceUrl, targetRoomId)) {
      redactedContent.posterImage.sourceUrl = '';
    }

    return redactedContent;
  }

  getCdnResources(content) {
    const cdnResources = [];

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
