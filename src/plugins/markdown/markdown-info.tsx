import * as z from 'zod';
import React from 'react';
import MarkdownIcon from './markdown-icon.tsx';
import cloneDeep from '../../utils/clone-deep.js';
import MarkdownDisplay from './markdown-display.tsx';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import { couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { validate } from '../../domain/validation.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';

const contentSchema = z.strictObject({
  text: z.string(),
  width: z.number().min(0).max(100)
});

export type MarkdownContent = z.infer<typeof contentSchema>;

class MarkdownInfo implements PluginInfo<MarkdownContent> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'markdown';

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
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
    return (await import('./markdown-editor.tsx')).default;
  }

  getDefaultContent(): MarkdownContent {
    return {
      text: '',
      width: 100
    };
  }

  getTextRepresentation(content: MarkdownContent) {
    return `width: ${content.width}\n\n${content.text}`;
  }

  validateContent(content: unknown) {
    validate(content, contentSchema);
  }

  cloneContent(content: MarkdownContent) {
    return cloneDeep(content);
  }

  redactContent(content: MarkdownContent, targetRoomId: string | null) {
    const redactedContent = cloneDeep(content);

    redactedContent.text = this.gfm.redactCdnResources(redactedContent.text, (url: string) =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    return redactedContent;
  }

  getCdnResources(content: MarkdownContent) {
    return this.gfm.extractCdnResources(content.text);
  }
}

export default MarkdownInfo;
