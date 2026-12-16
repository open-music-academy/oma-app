import * as z from 'zod';
import React from 'react';
import { DISPLAY_MODE } from './constants.js';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import AudioWaveformIcon from './audio-waveform-icon.jsx';
import { getDefaultContent } from './audio-waveform-utils.js';
import { isInternalSourceType, couldAccessUrlFromRoom } from '../../utils/source-utils.js';
import { validate } from '../../domain/validation.ts';

class AudioWaveformInfo {
  static typeName = 'audio-waveform';

  getDisplayName(t) {
    return t('audioWaveform:name');
  }

  getIcon() {
    return <AudioWaveformIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.audioVideo, PLUGIN_GROUP.interactive];
  }

  async resolveDisplayComponent() {
    return (await import('./audio-waveform-display.jsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./audio-waveform-editor.jsx')).default;
  }

  getDefaultContent() {
    return getDefaultContent();
  }

  validateContent(content) {
    const schema = z.strictObject({
      sourceUrl: z.string(),
      width: z.number().min(0).max(100),
      displayMode: z.enum(DISPLAY_MODE),
      interactivityConfig: z.strictObject({
        penColor: z.string().min(1),
        baselineColor: z.string().min(1),
        backgroundColor: z.string().min(1),
        opacityWhenResolved: z.number().min(0).max(1)
      })
    });

    validate(content, schema);
  }

  cloneContent(content) {
    return cloneDeep(content);
  }

  redactContent(content, targetRoomId) {
    const redactedContent = cloneDeep(content);

    if (!couldAccessUrlFromRoom(redactedContent.sourceUrl, targetRoomId)) {
      redactedContent.sourceUrl = '';
    }

    return redactedContent;
  }

  getCdnResources(content) {
    const cdnResources = [];

    if (isInternalSourceType({ url: content.sourceUrl })) {
      cdnResources.push(content.sourceUrl);
    }

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default AudioWaveformInfo;
