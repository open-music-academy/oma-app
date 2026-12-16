import * as z from 'zod';
import React from 'react';
import IconComponent from './progression-models-icon.jsx';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import { couldAccessUrlFromRoom } from '../../utils/source-utils.js';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { validate } from '../../domain/validation.ts';

class ProgressionModelsInfo {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'musikisum/educandu-plugin-progression-models';

  constructor(gfm) {
    this.gfm = gfm;
  }

  getDisplayName(t) {
    return t('musikisum/educandu-plugin-progression-models:name');
  }

  getIcon() {
    return <IconComponent />;
  }

  getGroups() {
    return [PLUGIN_GROUP.other];
  }

  async resolveDisplayComponent() {
    return (await import('./progression-models-display.jsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./progression-models-editor.jsx')).default;
  }

  getDefaultContent() {
    return {
      width: 70,
      transposeValue: 0,
      tempo: 120,
      measure: 'C|',
      invertRhythm: false,
      measuresPerLine: 6,
      stretchLastLine: false,
      showDescription: false,
      hideUpperSystem: false,
      hideLowerSystem: false,
      withTies: false,
      showExample: false,
      example: {
        name: '',
        abc: ''
      },
      selectedModel: 'cadence',
      modelTemplates: []
    };
  }

  validateContent(content) {
    const schema = z.strictObject({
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

    validate(content, schema);
  }

  cloneContent(content) {
    return cloneDeep(content);
  }

  redactContent(content, targetRoomId) {
    const redactedContent = cloneDeep(content);
    redactedContent.modelTemplates.forEach(obj => {
      obj.customDescription = this.gfm.redactCdnResources(obj.customDescription, url =>
        couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
      );
    });
    return redactedContent;
  }

  getCdnResources(content) {
    const clonedContent = cloneDeep(content);
    const templates = clonedContent.modelTemplates;
    const linkArr = [];
    for (let index = 0; index < templates.length; index += 1) {
      const des = templates[index];
      const tempArrr = this.gfm.extractCdnResources(des.customDescription);
      linkArr.push(...tempArrr);
    }
    return linkArr;
  }
}

export default ProgressionModelsInfo;
