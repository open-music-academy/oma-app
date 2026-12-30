import * as z from 'zod';
import React from 'react';
import uniqueId from '../../utils/unique-id.js';
import cloneDeep from '../../utils/clone-deep.js';
import InteractiveMediaIcon from './interactive-media-icon.tsx';
import { MEDIA_ASPECT_RATIO, PLUGIN_GROUP } from '../../domain/constants.js';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { isInternalSourceType, couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import { validate } from '../../domain/validation.ts';
import { DUPLICATE_KEYS_MESSAGE, hasUniqueKeys } from '../../domain/schemas/shared-schemas.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';

const contentSchema = z.strictObject({
  sourceUrl: z.string(),
  copyrightNotice: z.string(),
  playbackRange: z.array(z.number().min(0).max(1)),
  aspectRatio: z.enum(MEDIA_ASPECT_RATIO),
  showVideo: z.boolean(),
  width: z.number().min(0).max(100),
  initialVolume: z.number().min(0).max(1),
  chapters: z
    .array(
      z.strictObject({
        key: z.string().min(1),
        startPosition: z.number().min(0).max(1),
        title: z.string(),
        text: z.string(),
        answers: z.array(z.string()),
        correctAnswerIndex: z.number().min(-1)
      })
    )
    .refine(hasUniqueKeys, DUPLICATE_KEYS_MESSAGE),
  posterImage: z.strictObject({
    sourceUrl: z.string()
  })
});

export type InteractiveMediaContent = z.infer<typeof contentSchema>;

class InteractiveMediaInfo implements PluginInfo<InteractiveMediaContent> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'interactive-media';

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
    return t('interactiveMedia:name');
  }

  getIcon() {
    return <InteractiveMediaIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.audioVideo, PLUGIN_GROUP.interactive];
  }

  async resolveDisplayComponent() {
    return (await import('./interactive-media-display.tsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./interactive-media-editor.tsx')).default;
  }

  getDefaultChapter() {
    return {
      key: uniqueId.create(),
      startPosition: 0,
      title: '',
      text: '',
      answers: [],
      correctAnswerIndex: -1
    };
  }

  getDefaultContent(): InteractiveMediaContent {
    return {
      sourceUrl: '',
      copyrightNotice: '',
      playbackRange: [0, 1],
      aspectRatio: MEDIA_ASPECT_RATIO.sixteenToNine,
      showVideo: false,
      width: 100,
      initialVolume: 1,
      chapters: [this.getDefaultChapter()],
      posterImage: {
        sourceUrl: ''
      }
    };
  }

  validateContent(content: unknown) {
    validate(content, contentSchema);
  }

  cloneContent(content: InteractiveMediaContent) {
    return cloneDeep(content);
  }

  redactContent(content: InteractiveMediaContent, targetRoomId: string | null) {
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

    for (const chapter of redactedContent.chapters) {
      chapter.text = this.gfm.redactCdnResources(chapter.text, (url: string) =>
        couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
      );

      chapter.answers = chapter.answers.map(answer => {
        return this.gfm.redactCdnResources(answer, (url: string) =>
          couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
        );
      });
    }

    return redactedContent;
  }

  getCdnResources(content: InteractiveMediaContent) {
    const cdnResources: string[] = [];

    cdnResources.push(...this.gfm.extractCdnResources(content.copyrightNotice));

    if (isInternalSourceType({ url: content.sourceUrl })) {
      cdnResources.push(content.sourceUrl);
    }

    if (isInternalSourceType({ url: content.posterImage.sourceUrl })) {
      cdnResources.push(content.posterImage.sourceUrl);
    }

    for (const chapter of content.chapters) {
      cdnResources.push(...this.gfm.extractCdnResources(chapter.text));

      for (const answer of chapter.answers) {
        cdnResources.push(...this.gfm.extractCdnResources(answer));
      }
    }

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default InteractiveMediaInfo;
