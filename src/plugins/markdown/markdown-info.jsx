import * as z from 'zod';
import React from 'react';
import MarkdownIcon from './markdown-icon.jsx';
import cloneDeep from '../../utils/clone-deep.js';
import MarkdownDisplay from './markdown-display.jsx';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import { couldAccessUrlFromRoom } from '../../utils/source-utils.js';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { validate } from '../../domain/validation.ts';

class MarkdownInfo {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'markdown';

  constructor(gfm) {
    this.gfm = gfm;
  }

  getDisplayName(t) {
    return t('markdown:name');
  }

  getIcon() {
    return <MarkdownIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.mostUsed, PLUGIN_GROUP.textImage];
  }

  async resolveDisplayComponent() {
    return await Promise.resolve(MarkdownDisplay);
  }

  async resolveEditorComponent() {
    return (await import('./markdown-editor.jsx')).default;
  }

  getDefaultContent() {
    return {
      text: '',
      width: 100
    };
  }

  getTextRepresentation(content) {
    return `width: ${content.width}\n\n${content.text}`;
  }

  validateContent(content) {
    const schema = z.strictObject({
      text: z.string(),
      width: z.number().min(0).max(100)
    });

    validate(content, schema);
  }

  cloneContent(content) {
    return cloneDeep(content);
  }

  redactContent(content, targetRoomId) {
    const redactedContent = cloneDeep(content);

    redactedContent.text = this.gfm.redactCdnResources(redactedContent.text, url =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    return redactedContent;
  }

  getCdnResources(content) {
    return this.gfm.extractCdnResources(content.text);
  }
}

export default MarkdownInfo;
