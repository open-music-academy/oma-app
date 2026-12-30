import * as z from 'zod';
import React from 'react';
import GapGeniusIcon from './gap-genius-icon.tsx';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.ts';
import { couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { validate } from '../../domain/validation.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';

const replacementSchema = z.strictObject({
  index: z.int().min(0),
  expression: z.string().min(1),
  gaptext: z.string().optional(),
  list: z.array(z.string())
});

const contentSchema = z.strictObject({
  width: z.number().min(0).max(100),
  text: z.string(),
  cacheText: z.string(),
  footnotes: z.boolean(),
  showExample: z.boolean(),
  showFillIns: z.boolean(),
  replacements: z.array(replacementSchema)
});

export type GapGeniusContent = z.infer<typeof contentSchema>;
export type Replacement = GapGeniusContent['replacements'][number];

class GapGeniusInfo implements PluginInfo<GapGeniusContent> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'musikisum/educandu-plugin-gap-genius';

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
    return t('musikisum/educandu-plugin-gap-genius:name');
  }

  getIcon() {
    return <GapGeniusIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.interactive, PLUGIN_GROUP.textImage];
  }

  async resolveDisplayComponent() {
    return (await import('./gap-genius-display.tsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./gap-genius-editor.tsx')).default;
  }

  getDefaultContent(): GapGeniusContent {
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

  validateContent(content: unknown) {
    validate(content, contentSchema);
  }

  cloneContent(content: GapGeniusContent) {
    return cloneDeep(content);
  }

  redactContent(content: GapGeniusContent, targetRoomId: string | null) {
    const redactedContent = cloneDeep(content);
    const redact = (url: string) => (couldAccessUrlFromRoom(url, targetRoomId) ? url : '');

    redactedContent.text = this.gfm.redactCdnResources(redactedContent.text || '', redact);
    redactedContent.cacheText = this.gfm.redactCdnResources(redactedContent.cacheText || '', redact);

    return redactedContent;
  }

  getCdnResources(content: GapGeniusContent) {
    return [
      ...this.gfm.extractCdnResources(content.text || ''),
      ...this.gfm.extractCdnResources(content.cacheText || '')
    ];
  }
}

export default GapGeniusInfo;
