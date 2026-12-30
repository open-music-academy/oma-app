import * as z from 'zod';
import React from 'react';
import SeparatorIcon from './separator-icon.tsx';
import cloneDeep from '../../utils/clone-deep.js';
import SeparatorDisplay from './separator-display.tsx';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import { COLOR_INTENSITY, TITLE_POSITION } from './constants.ts';
import { couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { validate } from '../../domain/validation.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';

const contentSchema = z.strictObject({
  title: z.string(),
  titlePosition: z.enum(TITLE_POSITION),
  colorIntensity: z.enum(COLOR_INTENSITY),
  width: z.number().min(0).max(100)
});

export type SeparatorContent = z.infer<typeof contentSchema>;

class SeparatorInfo implements PluginInfo<SeparatorContent> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'separator';

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
    return t('separator:name');
  }

  getIcon() {
    return <SeparatorIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.textImage];
  }

  async resolveDisplayComponent() {
    return await Promise.resolve(SeparatorDisplay);
  }

  async resolveEditorComponent() {
    return (await import('./separator-editor.tsx')).default;
  }

  getDefaultContent(): SeparatorContent {
    return {
      title: '',
      titlePosition: TITLE_POSITION.center,
      colorIntensity: COLOR_INTENSITY.normal,
      width: 100
    };
  }

  validateContent(content: unknown) {
    validate(content, contentSchema);
  }

  cloneContent(content: SeparatorContent) {
    return cloneDeep(content);
  }

  redactContent(content: SeparatorContent, targetRoomId: string | null) {
    const redactedContent = cloneDeep(content);

    redactedContent.title = this.gfm.redactCdnResources(redactedContent.title, (url: string) =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    return redactedContent;
  }

  getCdnResources(content: SeparatorContent) {
    const cdnResources: string[] = [];

    cdnResources.push(...this.gfm.extractCdnResources(content.title));

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default SeparatorInfo;
