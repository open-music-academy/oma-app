import * as z from 'zod';
import React from 'react';
import { getDefaultContent } from './default-content.ts';
import IconComponent from './orchestration-assistant-icon.tsx';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.ts';
import { couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { validate } from '../../domain/validation.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';
import type { Instrument } from './orchestration-assistant-types.ts';

const instrumentSchema = z.strictObject({
  id: z.string().min(1),
  name: z.string().nullish(),
  begin: z.number().min(1).max(49).optional(),
  end: z.number().min(2).max(51).optional(),
  before: z.boolean().optional(),
  after: z.boolean().optional(),
  color: z.string().nullish(),
  de: z.string().nullish(),
  en: z.string().nullish()
});

const contentSchema = z.strictObject({
  _v: z.string().min(1).optional(),
  width: z.number().min(0).max(100),
  from: z.int().min(1).max(50),
  to: z.int().min(1).max(50),
  before: z.boolean().optional(),
  after: z.boolean().optional(),
  instrumentsSelection: z.array(instrumentSchema).optional(),
  customInstrumentsCache: z.array(instrumentSchema).optional()
});

export type OrchestrationAssistantContent = Omit<
  z.infer<typeof contentSchema>,
  'instrumentsSelection' | 'customInstrumentsCache'
> & {
  instrumentsSelection?: Instrument[];
  customInstrumentsCache?: Instrument[];
};

class OrchestrationAssitantInfo implements PluginInfo<OrchestrationAssistantContent> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'musikisum/educandu-plugin-orchestration-assistant';

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
    return t('musikisum/educandu-plugin-orchestration-assistant:name');
  }

  getIcon() {
    return <IconComponent />;
  }

  getGroups() {
    return [PLUGIN_GROUP.other];
  }

  async resolveDisplayComponent() {
    return (await import('./orchestration-assistant-display.tsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./orchestration-assistant-editor.tsx')).default;
  }

  getDefaultContent(): OrchestrationAssistantContent {
    return getDefaultContent();
  }

  validateContent(content: unknown) {
    validate(content, contentSchema);
  }

  cloneContent(content: OrchestrationAssistantContent) {
    return cloneDeep(content);
  }

  redactContent(content: OrchestrationAssistantContent, targetRoomId: string | null) {
    const redactedContent = cloneDeep(content);

    const redactField = (str: string | null | undefined) => {
      if (typeof str === 'string') {
        return this.gfm.redactCdnResources(str, (url: string) => {
          return couldAccessUrlFromRoom(url, targetRoomId) ? url : '';
        });
      }
      return str;
    };

    const redactArray = (arr: Instrument[] | undefined) => {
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

  getCdnResources(content: OrchestrationAssistantContent) {
    const collectFromArray = (arr: Instrument[] | undefined): string[] => {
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
