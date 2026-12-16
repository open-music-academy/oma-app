import * as z from 'zod';
import React from 'react';
import GapGeniusIcon from './gap-genius-icon.jsx';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import { couldAccessUrlFromRoom } from '../../utils/source-utils.js';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { validate } from '../../domain/validation.ts';

class GapGeniusInfo {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'musikisum/educandu-plugin-gap-genius';

  constructor(gfm) {
    this.gfm = gfm;
  }

  getDisplayName(t) {
    return t('musikisum/educandu-plugin-gap-genius:name');
  }

  getIcon() {
    return <GapGeniusIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.interactive, PLUGIN_GROUP.textImage];
  }

  async resolveDisplayComponent() {
    return (await import('./gap-genius-display.jsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./gap-genius-editor.jsx')).default;
  }

  getDefaultContent() {
    return {
      width: 100,
      text: '',
      cacheText: '',
      footnotes: false,
      showExample: false,
      showFillIns: false,
      replacements: []
    };
  }

  validateContent(content) {
    const replacementSchema = z.strictObject({
      index: z.int().min(0),
      expression: z.string().min(1),
      gaptext: z.string().optional(),
      list: z.array(z.string())
    });
    const schema = z.strictObject({
      width: z.number().min(0).max(100),
      text: z.string(),
      cacheText: z.string(),
      footnotes: z.boolean(),
      showExample: z.boolean(),
      showFillIns: z.boolean(),
      replacements: z.array(replacementSchema)
    });

    validate(content, schema);
  }

  cloneContent(content) {
    return cloneDeep(content);
  }

  redactContent(content, targetRoomId) {
    const redactedContent = cloneDeep(content);
    const redact = url => (couldAccessUrlFromRoom(url, targetRoomId) ? url : '');

    redactedContent.text = this.gfm.redactCdnResources(redactedContent.text || '', redact);
    redactedContent.cacheText = this.gfm.redactCdnResources(redactedContent.cacheText || '', redact);

    return redactedContent;
  }

  getCdnResources(content) {
    return [
      ...this.gfm.extractCdnResources(content.text || ''),
      ...this.gfm.extractCdnResources(content.cacheText || '')
    ];
  }
}

export default GapGeniusInfo;
