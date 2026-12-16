import * as z from 'zod';
import React from 'react';
import cloneDeep from '../../utils/clone-deep.js';
import DiagramNetIcon from './diagram-net-icon.jsx';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import DiagramNetDisplay from './diagram-net-display.jsx';
import { validate } from '../../domain/validation.ts';

class DiagramNetInfo {
  static typeName = 'diagram-net';

  getDisplayName(t) {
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
    return (await import('./diagram-net-editor.jsx')).default;
  }

  getDefaultContent() {
    return {
      xml: null,
      image: null,
      width: 100
    };
  }

  validateContent(content) {
    const schema = z.strictObject({
      xml: z.string().min(1).nullable(),
      image: z.string().min(1).nullable(),
      width: z.number().min(0).max(100)
    });

    validate(content, schema);
  }

  cloneContent(content) {
    return cloneDeep(content);
  }

  redactContent(content) {
    return cloneDeep(content);
  }

  getCdnResources() {
    return [];
  }
}

export default DiagramNetInfo;
