import * as z from 'zod';
import React from 'react';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import TableOfContentsIcon from './table-of-contents-icon.tsx';
import TableOfContentsDisplay from './table-of-contents-display.tsx';
import { couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { validate } from '../../domain/validation.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';

const contentSchema = z.strictObject({
  minLevel: z.number().min(1).max(6),
  maxLevel: z.number().min(1).max(6),
  text: z.string()
});

export type TableOfContentsContent = z.infer<typeof contentSchema>;

class TableOfContentsInfo implements PluginInfo<TableOfContentsContent> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'table-of-contents';

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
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
    return (await import('./table-of-contents-editor.tsx')).default;
  }

  getDefaultContent(t: TFunction): TableOfContentsContent {
    return {
      minLevel: 1,
      maxLevel: 6,
      text: t('tableOfContents:defaultTextMarkdown')
    };
  }

  validateContent(content: unknown) {
    validate(content, contentSchema);
  }

  cloneContent(content: TableOfContentsContent) {
    return cloneDeep(content);
  }

  redactContent(content: TableOfContentsContent, targetRoomId: string | null) {
    const redactedContent = cloneDeep(content);

    redactedContent.text = this.gfm.redactCdnResources(redactedContent.text, (url: string) =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    return redactedContent;
  }

  getCdnResources(content: TableOfContentsContent) {
    return this.gfm.extractCdnResources(content.text);
  }
}

export default TableOfContentsInfo;
