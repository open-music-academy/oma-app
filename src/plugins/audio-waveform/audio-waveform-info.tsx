import * as z from 'zod';
import React from 'react';
import { DISPLAY_MODE } from './constants.ts';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.ts';
import AudioWaveformIcon from './audio-waveform-icon.tsx';
import { getDefaultContent } from './audio-waveform-utils.ts';
import { isInternalSourceType, couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import { validate } from '../../domain/validation.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';

const contentSchema = z.strictObject({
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

export type AudioWaveformContent = z.infer<typeof contentSchema>;

class AudioWaveformInfo implements PluginInfo<AudioWaveformContent> {
  static typeName = 'audio-waveform';

  getDisplayName(t: TFunction) {
    return t('audioWaveform:name');
  }

  getIcon() {
    return <AudioWaveformIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.audioVideo, PLUGIN_GROUP.interactive];
  }

  async resolveDisplayComponent() {
    return (await import('./audio-waveform-display.tsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./audio-waveform-editor.tsx')).default;
  }

  getDefaultContent(): AudioWaveformContent {
    return getDefaultContent();
  }

  validateContent(content: unknown) {
    validate(content, contentSchema);
  }

  cloneContent(content: AudioWaveformContent) {
    return cloneDeep(content);
  }

  redactContent(content: AudioWaveformContent, targetRoomId: string | null) {
    const redactedContent = cloneDeep(content);

    if (!couldAccessUrlFromRoom(redactedContent.sourceUrl, targetRoomId)) {
      redactedContent.sourceUrl = '';
    }

    return redactedContent;
  }

  getCdnResources(content: AudioWaveformContent) {
    const cdnResources: string[] = [];

    if (isInternalSourceType({ url: content.sourceUrl })) {
      cdnResources.push(content.sourceUrl);
    }

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default AudioWaveformInfo;
