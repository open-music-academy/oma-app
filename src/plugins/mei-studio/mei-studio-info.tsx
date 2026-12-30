import * as z from 'zod';
import React from 'react';
import MeiStudioIcon from './mei-studio-icon.tsx';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import {
  MAX_ZOOM_VALUE,
  MIN_ZOOM_VALUE,
  DEFAULT_SPACING_SYSTEM_VALUE,
  MAX_SPACING_SYSTEM_VALUE,
  MIN_SPACING_SYSTEM_VALUE,
  DEFAULT_MEASURES_PER_LINE_VALUE,
  MAX_MEASURES_PER_LINE_VALUE,
  MIN_MEASURES_PER_LINE_VALUE,
  DEFAULT_HIGHLIGHT_COLOR_VALUE,
  MIN_VOICE_VOLUME_VALUE,
  MAX_VOICE_VOLUME_VALUE,
  DEFAULT_TEMPO_VALUE,
  MIN_TEMPO_VALUE,
  MAX_TEMPO_VALUE,
  DEFAULT_REMOVE_SILENCE_VALUE
} from './constants.ts';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { isInternalSourceType, couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import { validate } from '../../domain/validation.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';

const contentSchema = z.strictObject({
  sourceUrl: z.string(),
  zoom: z.number().min(MIN_ZOOM_VALUE).max(MAX_ZOOM_VALUE),
  spacingSystem: z.number().min(MIN_SPACING_SYSTEM_VALUE).max(MAX_SPACING_SYSTEM_VALUE),
  measuresPerLine: z.int().min(MIN_MEASURES_PER_LINE_VALUE).max(MAX_MEASURES_PER_LINE_VALUE),
  width: z.number().min(0).max(100),
  copyrightNotice: z.string(),
  soundEnabled: z.boolean(),
  playbackEnabled: z.boolean(),
  tempo: z.number().min(MIN_TEMPO_VALUE).max(MAX_TEMPO_VALUE),
  removeSilence: z.boolean(),
  voiceVolumes: z.record(z.string().min(1), z.number().min(MIN_VOICE_VOLUME_VALUE).max(MAX_VOICE_VOLUME_VALUE)),
  highlightColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .min(1),
  // Optional: content saved before this field was introduced doesn't have it yet. Every place that reads it
  // falls back to [] (mei-document.tsx, mei-studio-display.tsx, mei-studio-editor.tsx).
  hiddenVoices: z.array(z.string().min(1)).optional()
});

export type MeiStudioContent = z.infer<typeof contentSchema>;

class MeiStudioInfo implements PluginInfo<MeiStudioContent> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'musikisum/educandu-plugin-mei-studio';

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
    return t('musikisum/educandu-plugin-mei-studio:name');
  }

  getIcon() {
    return <MeiStudioIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.other];
  }

  async resolveDisplayComponent() {
    return (await import('./mei-studio-display.tsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./mei-studio-editor.tsx')).default;
  }

  getDefaultContent(): MeiStudioContent {
    return {
      sourceUrl: '',
      zoom: 0.35,
      spacingSystem: DEFAULT_SPACING_SYSTEM_VALUE,
      measuresPerLine: DEFAULT_MEASURES_PER_LINE_VALUE,
      width: 100,
      copyrightNotice: '',
      soundEnabled: true,
      playbackEnabled: false,
      tempo: DEFAULT_TEMPO_VALUE,
      removeSilence: DEFAULT_REMOVE_SILENCE_VALUE,
      voiceVolumes: {},
      highlightColor: DEFAULT_HIGHLIGHT_COLOR_VALUE,
      hiddenVoices: []
    };
  }

  validateContent(content: unknown) {
    validate(content, contentSchema);
  }

  cloneContent(content: MeiStudioContent) {
    return cloneDeep(content);
  }

  redactContent(content: MeiStudioContent, targetRoomId: string | null) {
    const redactedContent = cloneDeep(content);

    redactedContent.copyrightNotice = this.gfm.redactCdnResources(redactedContent.copyrightNotice, (url: string) =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    if (!couldAccessUrlFromRoom(redactedContent.sourceUrl, targetRoomId)) {
      redactedContent.sourceUrl = '';
    }

    return redactedContent;
  }

  getCdnResources(content: MeiStudioContent) {
    const cdnResources: string[] = [];

    cdnResources.push(...this.gfm.extractCdnResources(content.copyrightNotice));

    if (isInternalSourceType({ url: content.sourceUrl })) {
      cdnResources.push(content.sourceUrl);
    }

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default MeiStudioInfo;
