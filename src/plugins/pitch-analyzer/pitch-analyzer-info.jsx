import * as z from 'zod';
import React from 'react';
import { TASK_MODE, TASK_AUDIO_TYPE } from './constants.js';
import { getDefaultContent } from './default-content.js';
import PitchAnalyzerIcon from './pitch-analyzer-icon.jsx';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { isInternalSourceType, couldAccessUrlFromRoom } from '../../utils/source-utils.js';
import { validate } from '../../domain/validation.ts';

class PitchAnalyzerInfo {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'musikisum/educandu-plugin-pitch-analyzer';

  constructor(gfm) {
    this.gfm = gfm;
  }

  getDisplayName(t) {
    return t('musikisum/educandu-plugin-pitch-analyzer:name');
  }

  getIcon() {
    return <PitchAnalyzerIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.interactive];
  }

  async resolveDisplayComponent() {
    return (await import('./pitch-analyzer-display.jsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./pitch-analyzer-editor.jsx')).default;
  }

  getDefaultContent() {
    return getDefaultContent();
  }

  validateContent(content) {
    const schema = z.looseObject({
      width: z.number().min(0).max(100),
      taskMode: z.enum(TASK_MODE).optional(),
      taskWidth: z.number().min(0).max(100).optional(),
      taskDescription: z.string().optional(),
      taskAbcCode: z.string().optional(),
      taskImage: z
        .strictObject({
          sourceUrl: z.string(),
          copyrightNotice: z.string()
        })
        .optional(),
      taskAudioType: z.enum(TASK_AUDIO_TYPE).optional(),
      taskAudioSourceUrl: z.string().optional()
    });

    validate(content, schema);
  }

  cloneContent(content) {
    return cloneDeep(content);
  }

  redactContent(content, targetRoomId) {
    const redactedContent = cloneDeep(content);

    redactedContent.taskDescription = this.gfm.redactCdnResources(redactedContent.taskDescription, url =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    if (redactedContent.taskImage) {
      redactedContent.taskImage.copyrightNotice = this.gfm.redactCdnResources(
        redactedContent.taskImage.copyrightNotice,
        url => (couldAccessUrlFromRoom(url, targetRoomId) ? url : '')
      );

      if (!couldAccessUrlFromRoom(redactedContent.taskImage.sourceUrl, targetRoomId)) {
        redactedContent.taskImage.sourceUrl = '';
      }
    }

    if (!couldAccessUrlFromRoom(redactedContent.taskAudioSourceUrl, targetRoomId)) {
      redactedContent.taskAudioSourceUrl = '';
    }

    return redactedContent;
  }

  getCdnResources(content) {
    const cdnResources = [];

    cdnResources.push(...this.gfm.extractCdnResources(content.taskDescription));
    if (content.taskImage) {
      cdnResources.push(...this.gfm.extractCdnResources(content.taskImage.copyrightNotice));

      if (isInternalSourceType({ url: content.taskImage.sourceUrl })) {
        cdnResources.push(content.taskImage.sourceUrl);
      }
    }

    if (isInternalSourceType({ url: content.taskAudioSourceUrl })) {
      cdnResources.push(content.taskAudioSourceUrl);
    }

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default PitchAnalyzerInfo;
