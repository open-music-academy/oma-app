import * as z from 'zod';
import React from 'react';
import cloneDeep from '../../utils/clone-deep.js';
import DiagramNetIcon from './diagram-net-icon.tsx';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import DiagramNetDisplay from './diagram-net-display.tsx';
import { validate } from '../../domain/validation.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';

const contentSchema = z.strictObject({
  xml: z.string().min(1).nullable(),
  image: z.string().min(1).nullable(),
  width: z.number().min(0).max(100)
});

export type DiagramNetContent = z.infer<typeof contentSchema>;

class DiagramNetInfo implements PluginInfo<DiagramNetContent> {
  static typeName = 'diagram-net';

  getDisplayName(t: TFunction) {
    return t('diagramNet:name');
  }

  getIcon() {
    return <DiagramNetIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.textImage];
  }

  async resolveDisplayComponent() {
    return await Promise.resolve(DiagramNetDisplay);
  }

  async resolveEditorComponent() {
    return (await import('./diagram-net-editor.tsx')).default;
  }

  getDefaultContent(): DiagramNetContent {
    return {
      xml: null,
      image: null,
      width: 100
    };
  }

  validateContent(content: unknown) {
    validate(content, contentSchema);
  }

  cloneContent(content: DiagramNetContent) {
    return cloneDeep(content);
  }

  redactContent(content: DiagramNetContent) {
    return cloneDeep(content);
  }

  getCdnResources() {
    return [];
  }
}

export default DiagramNetInfo;
