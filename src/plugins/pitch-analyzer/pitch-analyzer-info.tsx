import * as z from 'zod';
import React from 'react';
import { TASK_MODE, TASK_AUDIO_TYPE } from './constants.ts';
import { getDefaultContent } from './default-content.ts';
import PitchAnalyzerIcon from './pitch-analyzer-icon.tsx';
import cloneDeep from '../../utils/clone-deep.ts';
import { PLUGIN_GROUP } from '../../domain/constants.ts';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.ts';
import { isInternalSourceType, couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import { validate } from '../../domain/validation.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';
import type { ParsedScore } from './musicxml-score-parser.ts';

const contentSchema = z.looseObject({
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

// The names of the chords an author uploads, keyed by the prime form (Rahn) of their pitch class set
export type ChordMap = Record<
  string,
  { de?: string | string[]; en?: string | string[]; value?: string | string[] } | undefined
>;

// The schema accepts these keys without checking them
export type PitchAnalyzerContent = z.infer<typeof contentSchema> & {
  version?: string;
  chordMap?: ChordMap | null;
  parsedScore?: ParsedScore | null;
};

class PitchAnalyzerInfo implements PluginInfo<PitchAnalyzerContent> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'musikisum/educandu-plugin-pitch-analyzer';

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
    return t('musikisum/educandu-plugin-pitch-analyzer:name');
  }

  getIcon() {
    return <PitchAnalyzerIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.interactive];
  }

  async resolveDisplayComponent() {
    return (await import('./pitch-analyzer-display.tsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./pitch-analyzer-editor.tsx')).default;
  }

  getDefaultContent(): PitchAnalyzerContent {
    return getDefaultContent();
  }

  validateContent(content: unknown) {
    validate(content, contentSchema);
  }

  cloneContent(content: PitchAnalyzerContent) {
    return cloneDeep(content);
  }

  redactContent(content: PitchAnalyzerContent, targetRoomId: string | null) {
    const redactedContent = cloneDeep(content);

    redactedContent.taskDescription = this.gfm.redactCdnResources(redactedContent.taskDescription, (url: string) =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    if (redactedContent.taskImage) {
      redactedContent.taskImage.copyrightNotice = this.gfm.redactCdnResources(
        redactedContent.taskImage.copyrightNotice,
        (url: string) => (couldAccessUrlFromRoom(url, targetRoomId) ? url : '')
      );

      if (!couldAccessUrlFromRoom(redactedContent.taskImage.sourceUrl, targetRoomId)) {
        redactedContent.taskImage.sourceUrl = '';
      }
    }

    if (!couldAccessUrlFromRoom(redactedContent.taskAudioSourceUrl as string, targetRoomId)) {
      redactedContent.taskAudioSourceUrl = '';
    }

    return redactedContent;
  }

  getCdnResources(content: PitchAnalyzerContent) {
    const cdnResources: string[] = [];

    cdnResources.push(...this.gfm.extractCdnResources(content.taskDescription));
    if (content.taskImage) {
      cdnResources.push(...this.gfm.extractCdnResources(content.taskImage.copyrightNotice));

      if (isInternalSourceType({ url: content.taskImage.sourceUrl })) {
        cdnResources.push(content.taskImage.sourceUrl);
      }
    }

    if (isInternalSourceType({ url: content.taskAudioSourceUrl })) {
      cdnResources.push(content.taskAudioSourceUrl as string);
    }

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default PitchAnalyzerInfo;
