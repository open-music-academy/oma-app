import * as z from 'zod';
import React from 'react';
import IframeIcon from './iframe-icon.tsx';
import IframeDisplay from './iframe-display.tsx';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import { validate } from '../../domain/validation.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';

const contentSchema = z.strictObject({
  url: z.string(),
  width: z.number().min(0).max(100),
  height: z.number().min(0),
  isBorderVisible: z.boolean()
});

export type IframeContent = z.infer<typeof contentSchema>;

class IframeInfo implements PluginInfo<IframeContent> {
  static typeName = 'iframe';

  getDisplayName(t: TFunction) {
    return t('iframe:name');
  }

  getIcon() {
    return <IframeIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.other];
  }

  async resolveDisplayComponent() {
    return await Promise.resolve(IframeDisplay);
  }

  async resolveEditorComponent() {
    return (await import('./iframe-editor.tsx')).default;
  }

  getDefaultContent(): IframeContent {
    return {
      url: '',
      width: 100,
      height: 150,
      isBorderVisible: true
    };
  }

  validateContent(content: unknown) {
    validate(content, contentSchema);
  }

  cloneContent(content: IframeContent) {
    return cloneDeep(content);
  }

  redactContent(content: IframeContent) {
    return cloneDeep(content);
  }

  getCdnResources() {
    return [];
  }
}

export default IframeInfo;
