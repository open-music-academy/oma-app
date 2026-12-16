import * as z from 'zod';
import React from 'react';
import MusicMappingIcon from './music-mapping-icon.jsx';
import uniqueId from '../../utils/unique-id.js';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import { couldAccessUrlFromRoom } from '../../utils/source-utils.js';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { validate } from '../../domain/validation.ts';

class MusicMappingInfo {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'benewagner/educandu-plugin-music-mapping';

  constructor(gfm) {
    this.gfm = gfm;
  }

  getDisplayName(t) {
    return t('benewagner/educandu-plugin-music-mapping:name');
  }

  getIcon() {
    return <MusicMappingIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.interactive];
  }

  async resolveDisplayComponent() {
    return (await import('./music-mapping-display.jsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./music-mapping-editor.jsx')).default;
  }

  getDefaultElement() {
    return {
      key: uniqueId.create(),
      label: '',
      type: 'question',
      sourceUrl: '',
      text: '',
      cardType: 'text',
      abcCode: '',
      playMidi: false,
      playbackRange: [0, 1],
      copyrightNotice: ''
    };
  }

  getDefaultContent() {
    return {
      elements: [this.getDefaultElement()],
      answers: []
    };
  }

  validateContent(content) {
    const elementSchema = z.strictObject({
      key: z.string().min(1),
      label: z.string(),
      type: z.enum(['question', 'answer']),
      sourceUrl: z.string(),
      text: z.string(),
      cardType: z.enum(['text', 'image', 'audio', 'video', 'abc']),
      abcCode: z.string().optional(),
      playMidi: z.boolean().optional(),
      playbackRange: z.array(z.number().min(0).max(1)).length(2).optional(),
      copyrightNotice: z.string(),
      answers: z.array(z.string().min(1)).optional()
    });

    const answerMappingSchema = z.tuple([z.string().min(1), z.string()]);

    const schema = z.strictObject({
      elements: z.array(elementSchema),
      answers: z.array(answerMappingSchema)
    });

    validate(content, schema);
  }

  cloneContent(content) {
    return cloneDeep(content);
  }

  redactContent(content, targetRoomId) {
    const redactedContent = cloneDeep(content);

    const redactUrl = url => (couldAccessUrlFromRoom(url, targetRoomId) ? url : '');

    redactedContent.elements = (redactedContent.elements ?? []).map(element => ({
      ...element,
      sourceUrl: redactUrl(element.sourceUrl),
      copyrightNotice: this.gfm.redactCdnResources(element.copyrightNotice ?? '', redactUrl)
    }));

    return redactedContent;
  }

  getCdnResources(content) {
    const resources = [];
    for (const element of content.elements ?? []) {
      if (element.sourceUrl) {
        resources.push(element.sourceUrl);
      }
      if (element.copyrightNotice) {
        resources.push(...this.gfm.extractCdnResources(element.copyrightNotice));
      }
    }
    return resources;
  }
}

export default MusicMappingInfo;
