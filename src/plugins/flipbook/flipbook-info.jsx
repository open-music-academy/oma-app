import * as z from 'zod';
import React from 'react';
import FlipbookIcon from './flipbook-icon.jsx';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import { couldAccessUrlFromRoom } from '../../utils/source-utils.js';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { validate } from '../../domain/validation.ts';

class FlipbookInfo {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'musikisum/educandu-plugin-flipbook';

  allowsInput = false;

  constructor(gfm) {
    this.gfm = gfm;
  }

  getDisplayName(t) {
    return t('musikisum/educandu-plugin-flipbook:name');
  }

  getIcon() {
    return <FlipbookIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.textImage, PLUGIN_GROUP.audioVideo, PLUGIN_GROUP.interactive];
  }

  async resolveDisplayComponent() {
    return (await import('./flipbook-display.jsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./flipbook-editor.jsx')).default;
  }

  getDefaultContent() {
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

  validateContent(content) {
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

    const schema = z.looseObject({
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

    validate(content, schema);
  }

  cloneContent(content) {
    return cloneDeep(content);
  }

  redactContent(content, targetRoomId) {
    const redactedContent = cloneDeep(content);
    const redact = url => (couldAccessUrlFromRoom(url, targetRoomId) ? url : '');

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

  getCdnResources(content) {
    const resources = [];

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
