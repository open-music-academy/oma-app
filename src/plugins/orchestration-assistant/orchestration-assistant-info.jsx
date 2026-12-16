import * as z from 'zod';
import React from 'react';
import version from './version.js';
import IconComponent from './orchestration-assistant-icon.jsx';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import { couldAccessUrlFromRoom } from '../../utils/source-utils.js';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { validate } from '../../domain/validation.ts';

class OrchestrationAssitantInfo {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'musikisum/educandu-plugin-orchestration-assistant';

  constructor(gfm) {
    this.gfm = gfm;
  }

  getDisplayName(t) {
    return t('musikisum/educandu-plugin-orchestration-assistant:name');
  }

  getIcon() {
    return <IconComponent />;
  }

  getGroups() {
    return [PLUGIN_GROUP.other];
  }

  async resolveDisplayComponent() {
    return (await import('./orchestration-assistant-display.jsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./orchestration-assistant-editor.jsx')).default;
  }

  getDefaultContent() {
    return {
      _v: version.toString(),
      width: 100,
      from: 1,
      to: 50,
      instrumentsSelection: [],
      customInstrumentsCache: []
    };
  }

  validateContent(content) {
    const schema = z.strictObject({
      _v: z.string().min(1).optional(),
      width: z.number().min(0).max(100),
      from: z.int().min(1).max(50),
      to: z.int().min(1).max(50),
      before: z.boolean().optional(),
      after: z.boolean().optional(),
      instrumentsSelection: z
        .array(
          z.strictObject({
            id: z.string().min(1),
            name: z.string().nullish(),
            begin: z.number().min(1).max(49).optional(),
            end: z.number().min(2).max(51).optional(),
            before: z.boolean().optional(),
            after: z.boolean().optional(),
            color: z.string().nullish(),
            de: z.string().nullish(),
            en: z.string().nullish()
          })
        )
        .optional(),
      customInstrumentsCache: z
        .array(
          z.strictObject({
            id: z.string().min(1),
            name: z.string().nullish(),
            begin: z.number().min(1).max(49).optional(),
            end: z.number().min(2).max(51).optional(),
            before: z.boolean().optional(),
            after: z.boolean().optional(),
            color: z.string().nullish(),
            de: z.string().nullish(),
            en: z.string().nullish()
          })
        )
        .optional()
    });
    validate(content, schema);
  }

  cloneContent(content) {
    return cloneDeep(content);
  }

  redactContent(content, targetRoomId) {
    const redactedContent = cloneDeep(content);

    const redactField = str => {
      if (typeof str === 'string') {
        return this.gfm.redactCdnResources(str, url => {
          return couldAccessUrlFromRoom(url, targetRoomId) ? url : '';
        });
      }
      return str;
    };

    const redactArray = arr => {
      if (Array.isArray(arr)) {
        return arr.map(item => {
          if (!item || typeof item !== 'object') {
            return item;
          }
          return {
            ...item,
            de: redactField(item.de),
            en: redactField(item.en)
          };
        });
      }
      return arr;
    };

    redactedContent.instrumentsSelection = redactArray(redactedContent.instrumentsSelection);
    redactedContent.customInstrumentsCache = redactArray(redactedContent.customInstrumentsCache);
    return redactedContent;
  }

  getCdnResources(content) {
    const collectFromArray = arr => {
      if (Array.isArray(arr)) {
        return arr.flatMap(item => {
          if (!item || typeof item !== 'object') {
            return [];
          }
          const deRes = typeof item.de === 'string' ? this.gfm.extractCdnResources(item.de) : [];
          const enRes = typeof item.en === 'string' ? this.gfm.extractCdnResources(item.en) : [];
          return [...deRes, ...enRes];
        });
      }
      return [];
    };

    const resources = [
      ...collectFromArray(content.instrumentsSelection),
      ...collectFromArray(content.customInstrumentsCache)
    ];

    return [...new Set(resources)];
  }
}

export default OrchestrationAssitantInfo;
