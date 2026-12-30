import * as z from 'zod';
import React from 'react';
import AudioIcon from './audio-icon.tsx';
import AudioDisplay from './audio-display.tsx';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { isInternalSourceType, couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import { validate } from '../../domain/validation.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';

const contentSchema = z.strictObject({
  sourceUrl: z.string(),
  copyrightNotice: z.string(),
  playbackRange: z.array(z.number().min(0).max(1)),
  initialVolume: z.number().min(0).max(1),
  width: z.number().min(0).max(100)
});

export type AudioContent = z.infer<typeof contentSchema>;

class AudioInfo implements PluginInfo<AudioContent> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'audio';

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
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
    return (await import('./audio-editor.tsx')).default;
  }

  getDefaultContent(): AudioContent {
    return {
      sourceUrl: '',
      copyrightNotice: '',
      playbackRange: [0, 1],
      initialVolume: 1,
      width: 100
    };
  }

  validateContent(content: unknown) {
    validate(content, contentSchema);
  }

  cloneContent(content: AudioContent) {
    return cloneDeep(content);
  }

  redactContent(content: AudioContent, targetRoomId: string | null) {
    const redactedContent = cloneDeep(content);

    redactedContent.copyrightNotice = this.gfm.redactCdnResources(redactedContent.copyrightNotice, (url: string) =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    if (!couldAccessUrlFromRoom(content.sourceUrl, targetRoomId)) {
      redactedContent.sourceUrl = '';
    }

    return redactedContent;
  }

  getCdnResources(content: AudioContent) {
    const cdnResources: string[] = [];

    cdnResources.push(...this.gfm.extractCdnResources(content.copyrightNotice));

    if (isInternalSourceType({ url: content.sourceUrl })) {
      cdnResources.push(content.sourceUrl);
    }

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default AudioInfo;
