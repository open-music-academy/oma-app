import * as z from 'zod';
import React from 'react';
import { BEHAVIOR, INTENT } from './constants.ts';
import cloneDeep from '../../utils/clone-deep.js';
import AnnotationIcon from './annotation-icon.tsx';
import AnnotationDisplay from './annotation-display.tsx';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import { couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { validate } from '../../domain/validation.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';

const contentSchema = z.strictObject({
  title: z.string(),
  text: z.string(),
  behavior: z.enum(BEHAVIOR),
  intent: z.enum(INTENT),
  width: z.number().min(0).max(100)
});

export type AnnotationContent = z.infer<typeof contentSchema>;

class AnnotationInfo implements PluginInfo<AnnotationContent> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'annotation';

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
    return t('annotation:name');
  }

  getIcon() {
    return <AnnotationIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.textImage];
  }

  async resolveDisplayComponent() {
    return await Promise.resolve(AnnotationDisplay);
  }

  async resolveEditorComponent() {
    return (await import('./annotation-editor.tsx')).default;
  }

  getDefaultContent(): AnnotationContent {
    return {
      title: '',
      text: '',
      behavior: BEHAVIOR.expandable,
      intent: INTENT.neutral,
      width: 100
    };
  }

  validateContent(content: unknown) {
    validate(content, contentSchema);
  }

  cloneContent(content: AnnotationContent) {
    return cloneDeep(content);
  }

  redactContent(content: AnnotationContent, targetRoomId: string | null) {
    const redactedContent = cloneDeep(content);

    redactedContent.title = this.gfm.redactCdnResources(redactedContent.title, (url: string) =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    redactedContent.text = this.gfm.redactCdnResources(redactedContent.text, (url: string) =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    return redactedContent;
  }

  getCdnResources(content: AnnotationContent) {
    const cdnResources: string[] = [];

    cdnResources.push(...this.gfm.extractCdnResources(content.title));
    cdnResources.push(...this.gfm.extractCdnResources(content.text));

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default AnnotationInfo;
