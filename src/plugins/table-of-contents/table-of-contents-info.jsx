import * as z from 'zod';
import React from 'react';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import TableOfContentsIcon from './table-of-contents-icon.jsx';
import TableOfContentsDisplay from './table-of-contents-display.jsx';
import { couldAccessUrlFromRoom } from '../../utils/source-utils.js';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { validate } from '../../domain/validation.ts';

class TableOfContentsInfo {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'table-of-contents';

  constructor(gfm) {
    this.gfm = gfm;
  }

  getDisplayName(t) {
    return t('tableOfContents:name');
  }

  getIcon() {
    return <TableOfContentsIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.textImage];
  }

  async resolveDisplayComponent() {
    return await Promise.resolve(TableOfContentsDisplay);
  }

  async resolveEditorComponent() {
    return (await import('./table-of-contents-editor.jsx')).default;
  }

  getDefaultContent(t) {
    return {
      minLevel: 1,
      maxLevel: 6,
      text: t('tableOfContents:defaultTextMarkdown')
    };
  }

  validateContent(content) {
    const schema = z.strictObject({
      minLevel: z.number().min(1).max(6),
      maxLevel: z.number().min(1).max(6),
      text: z.string()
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

export default TableOfContentsInfo;
