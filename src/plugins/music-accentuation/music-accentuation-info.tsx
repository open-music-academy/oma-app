import * as z from 'zod';
import React from 'react';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import { BEHAVIOR, ICON, COLOR_SCHEME } from './constants.ts';
import MusicAccentuationIcon from './music-accentuation-icon.tsx';
import { couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { validate } from '../../domain/validation.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';

const contentSchema = z.strictObject({
  title: z.string(),
  icon: z.enum(ICON),
  colorScheme: z.enum(COLOR_SCHEME),
  behavior: z.enum(BEHAVIOR),
  text: z.string(),
  width: z.number().min(0).max(100)
});

export type MusicAccentuationContent = z.infer<typeof contentSchema>;

class MusicAccentuationInfo implements PluginInfo<MusicAccentuationContent> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'music-accentuation';

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
    return t('musicAccentuation:name');
  }

  getIcon() {
    return <MusicAccentuationIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.textImage];
  }

  async resolveDisplayComponent() {
    return (await import('./music-accentuation-display.tsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./music-accentuation-editor.tsx')).default;
  }

  getDefaultContent(): MusicAccentuationContent {
    return {
      title: '',
      icon: ICON.hint,
      colorScheme: COLOR_SCHEME.blue,
      behavior: BEHAVIOR.expandable,
      text: '',
      width: 100
    };
  }

  validateContent(content: unknown) {
    validate(content, contentSchema);
  }

  cloneContent(content: MusicAccentuationContent) {
    return cloneDeep(content);
  }

  redactContent(content: MusicAccentuationContent, targetRoomId: string | null) {
    const redactedContent = cloneDeep(content);

    redactedContent.title = this.gfm.redactCdnResources(redactedContent.title, (url: string) =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    redactedContent.text = this.gfm.redactCdnResources(redactedContent.text, (url: string) =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    return redactedContent;
  }

  getCdnResources(content: MusicAccentuationContent) {
    const cdnResources: string[] = [];

    cdnResources.push(...this.gfm.extractCdnResources(content.title));
    cdnResources.push(...this.gfm.extractCdnResources(content.text));

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default MusicAccentuationInfo;
