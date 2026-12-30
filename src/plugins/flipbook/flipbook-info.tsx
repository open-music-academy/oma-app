import * as z from 'zod';
import React from 'react';
import FlipbookIcon from './flipbook-icon.tsx';
import cloneDeep from '../../utils/clone-deep.ts';
import { PLUGIN_GROUP } from '../../domain/constants.ts';
import { couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.ts';
import { validate } from '../../domain/validation.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';

// Unknown keys are accepted: they come from older versions of the plugin
const pageSchema = z.looseObject({
  key: z.string().min(1),
  type: z.enum(['image', 'text', 'image+text', 'abc']),
  image: z.string().nullish(),
  text: z.string().nullish(),
  markdown: z.string().nullish(),
  abcSize: z.number().nullish(),
  abcPosition: z.string().min(1).nullish(),
  imagePosition: z.enum(['none', 'left', 'right', 'top', 'bottom']).nullish(),
  imageSize: z.number().nullish()
});

const contentSchema = z.looseObject({
  pages: z.array(pageSchema),
  width: z.number().min(0).max(100),
  height: z.number().min(100).max(2000).optional(),
  showCover: z.boolean().optional(),
  coverTitle: z.string().optional(),
  coverSubtitle: z.string().optional(),
  coverEdition: z.string().optional(),
  audioUrl: z.string().optional(),
  audioPlaybackRange: z.array(z.number()).length(2).optional(),
  audioWidth: z.number().min(0).max(100).optional(),
  audioTimecodes: z.array(z.number().nullable()).optional()
});

export type FlipbookPage = z.infer<typeof pageSchema>;

export type FlipbookContent = z.infer<typeof contentSchema>;

class FlipbookInfo implements PluginInfo<FlipbookContent> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'musikisum/educandu-plugin-flipbook';

  allowsInput = false;

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
    return t('musikisum/educandu-plugin-flipbook:name');
  }

  getIcon() {
    return <FlipbookIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.textImage, PLUGIN_GROUP.audioVideo, PLUGIN_GROUP.interactive];
  }

  async resolveDisplayComponent() {
    return (await import('./flipbook-display.tsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./flipbook-editor.tsx')).default;
  }

  getDefaultContent(): FlipbookContent {
    return {
      pages: [],
      width: 100,
      height: 550,
      showCover: false,
      coverTitle: '',
      coverSubtitle: '',
      coverEdition: '',
      audioUrl: '',
      audioPlaybackRange: [0, 1],
      audioWidth: 100,
      audioTimecodes: []
    };
  }

  validateContent(content: unknown) {
    validate(content, contentSchema);
  }

  cloneContent(content: FlipbookContent) {
    return cloneDeep(content);
  }

  redactContent(content: FlipbookContent, targetRoomId: string | null) {
    const redactedContent = cloneDeep(content);
    const redact = (url: string) => (couldAccessUrlFromRoom(url, targetRoomId) ? url : '');

    redactedContent.pages = redactedContent.pages.map(page => ({
      ...page,
      image: page.image && !couldAccessUrlFromRoom(page.image, targetRoomId) ? '' : page.image,
      text: this.gfm.redactCdnResources(page.text || '', redact),
      markdown: page.markdown ? this.gfm.redactCdnResources(page.markdown, redact) : page.markdown
    }));

    redactedContent.coverTitle = this.gfm.redactCdnResources(redactedContent.coverTitle || '', redact);
    redactedContent.coverSubtitle = this.gfm.redactCdnResources(redactedContent.coverSubtitle || '', redact);
    if (redactedContent.audioUrl && !couldAccessUrlFromRoom(redactedContent.audioUrl, targetRoomId)) {
      redactedContent.audioUrl = '';
    }

    return redactedContent;
  }

  getCdnResources(content: FlipbookContent) {
    const resources: string[] = [];

    for (const page of content.pages) {
      if (page.image) {
        resources.push(page.image);
      }
      if (page.text) {
        resources.push(...this.gfm.extractCdnResources(page.text));
      }
      if (page.markdown) {
        resources.push(...this.gfm.extractCdnResources(page.markdown));
      }
    }

    resources.push(...this.gfm.extractCdnResources(content.coverTitle || ''));
    resources.push(...this.gfm.extractCdnResources(content.coverSubtitle || ''));
    if (content.audioUrl) {
      resources.push(content.audioUrl);
    }

    return [...new Set(resources)].filter(Boolean);
  }
}

export default FlipbookInfo;
