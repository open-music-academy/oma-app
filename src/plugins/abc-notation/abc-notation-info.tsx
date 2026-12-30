import * as z from 'zod';
import React from 'react';
import cloneDeep from '../../utils/clone-deep.js';
import AbcNotationIcon from './abc-notation-icon.tsx';
import { PLUGIN_GROUP } from '../../domain/constants.ts';
import { couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { validate } from '../../domain/validation.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';

const contentSchema = z.strictObject({
  abcCode: z.string(),
  playMidi: z.boolean(),
  width: z.number().min(0).max(100),
  copyrightNotice: z.string()
});

export type AbcNotationContent = z.infer<typeof contentSchema>;

class AbcNotationInfo implements PluginInfo<AbcNotationContent> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'abc-notation';

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
    return t('abcNotation:name');
  }

  getIcon() {
    return <AbcNotationIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.other];
  }

  async resolveDisplayComponent() {
    return (await import('./abc-notation-display.tsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./abc-notation-editor.tsx')).default;
  }

  getDefaultContent(): AbcNotationContent {
    return {
      abcCode: '',
      playMidi: false,
      width: 100,
      copyrightNotice: ''
    };
  }

  validateContent(content: unknown) {
    validate(content, contentSchema);
  }

  cloneContent(content: AbcNotationContent) {
    return cloneDeep(content);
  }

  redactContent(content: AbcNotationContent, targetRoomId: string | null) {
    const redactedContent = cloneDeep(content);

    redactedContent.copyrightNotice = this.gfm.redactCdnResources(redactedContent.copyrightNotice, (url: string) =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    return redactedContent;
  }

  getCdnResources(content: AbcNotationContent) {
    return this.gfm.extractCdnResources(content.copyrightNotice);
  }
}

export default AbcNotationInfo;
