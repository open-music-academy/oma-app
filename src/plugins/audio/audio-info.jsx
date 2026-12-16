import * as z from 'zod';
import React from 'react';
import AudioIcon from './audio-icon.jsx';
import AudioDisplay from './audio-display.jsx';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { isInternalSourceType, couldAccessUrlFromRoom } from '../../utils/source-utils.js';
import { validate } from '../../domain/validation.ts';

class AudioInfo {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'audio';

  constructor(gfm) {
    this.gfm = gfm;
  }

  getDisplayName(t) {
    return t('audio:name');
  }

  getIcon() {
    return <AudioIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.mostUsed, PLUGIN_GROUP.audioVideo];
  }

  async resolveDisplayComponent() {
    return await Promise.resolve(AudioDisplay);
  }

  async resolveEditorComponent() {
    return (await import('./audio-editor.jsx')).default;
  }

  getDefaultContent() {
    return {
      sourceUrl: '',
      copyrightNotice: '',
      playbackRange: [0, 1],
      initialVolume: 1,
      width: 100
    };
  }

  validateContent(content) {
    const schema = z.strictObject({
      sourceUrl: z.string(),
      copyrightNotice: z.string(),
      playbackRange: z.array(z.number().min(0).max(1)),
      initialVolume: z.number().min(0).max(1),
      width: z.number().min(0).max(100)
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

    if (!couldAccessUrlFromRoom(content.sourceUrl, targetRoomId)) {
      redactedContent.sourceUrl = '';
    }

    return redactedContent;
  }

  getCdnResources(content) {
    const cdnResources = [];

    cdnResources.push(...this.gfm.extractCdnResources(content.copyrightNotice));

    if (isInternalSourceType({ url: content.sourceUrl })) {
      cdnResources.push(content.sourceUrl);
    }

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default AudioInfo;
