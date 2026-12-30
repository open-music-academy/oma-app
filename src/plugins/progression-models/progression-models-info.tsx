import * as z from 'zod';
import React from 'react';
import IconComponent from './progression-models-icon.tsx';
import { getDefaultContent } from './default-content.ts';
import cloneDeep from '../../utils/clone-deep.ts';
import { PLUGIN_GROUP } from '../../domain/constants.ts';
import { couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.ts';
import { validate } from '../../domain/validation.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';
import type { ModelTemplate } from './progression-models-types.ts';

const contentSchema = z.strictObject({
  width: z.number().min(0).max(100),
  transposeValue: z.number().max(3).min(-3).optional(),
  tempo: z.number().min(10).max(180).multipleOf(10),
  measure: z.string().min(1),
  stretchLastLine: z.boolean().optional(),
  invertRhythm: z.boolean().optional(),
  measuresPerLine: z.number().min(2).max(10),
  showDescription: z.boolean().optional(),
  hideUpperSystem: z.boolean().optional(),
  hideLowerSystem: z.boolean().optional(),
  withTies: z.boolean().optional(),
  showExample: z.boolean().optional(),
  example: z
    .strictObject({
      name: z.string().nullish(),
      abc: z.string().nullish()
    })
    .optional(),
  selectedModel: z.string().min(1).optional(),
  modelTemplates: z.array(z.any())
});

export type ProgressionModelsContent = Omit<z.infer<typeof contentSchema>, 'modelTemplates'> & {
  modelTemplates: ModelTemplate[];
};

class ProgressionModelsInfo implements PluginInfo<ProgressionModelsContent> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'musikisum/educandu-plugin-progression-models';

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
    return t('musikisum/educandu-plugin-progression-models:name');
  }

  getIcon() {
    return <IconComponent />;
  }

  getGroups() {
    return [PLUGIN_GROUP.other];
  }

  async resolveDisplayComponent() {
    return (await import('./progression-models-display.tsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./progression-models-editor.tsx')).default;
  }

  getDefaultContent(): ProgressionModelsContent {
    return getDefaultContent();
  }

  validateContent(content: unknown) {
    validate(content, contentSchema);
  }

  cloneContent(content: ProgressionModelsContent) {
    return cloneDeep(content);
  }

  redactContent(content: ProgressionModelsContent, targetRoomId: string | null) {
    const redactedContent = cloneDeep(content);
    redactedContent.modelTemplates.forEach(obj => {
      obj.customDescription = this.gfm.redactCdnResources(obj.customDescription, (url: string) =>
        couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
      );
    });
    return redactedContent;
  }

  getCdnResources(content: ProgressionModelsContent) {
    const clonedContent = cloneDeep(content);
    const templates = clonedContent.modelTemplates;
    const linkArr: string[] = [];
    for (let index = 0; index < templates.length; index += 1) {
      const des = templates[index];
      const tempArrr = this.gfm.extractCdnResources(des.customDescription);
      linkArr.push(...tempArrr);
    }
    return linkArr;
  }
}

export default ProgressionModelsInfo;
