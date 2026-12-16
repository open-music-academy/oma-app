import * as z from 'zod';
import React from 'react';
import IframeIcon from './iframe-icon.jsx';
import IframeDisplay from './iframe-display.jsx';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import { validate } from '../../domain/validation.ts';

class IframeInfo {
  static typeName = 'iframe';

  getDisplayName(t) {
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
    return (await import('./iframe-editor.jsx')).default;
  }

  getDefaultContent() {
    return {
      url: '',
      width: 100,
      height: 150,
      isBorderVisible: true
    };
  }

  validateContent(content) {
    const schema = z.strictObject({
      url: z.string(),
      width: z.number().min(0).max(100),
      height: z.number().min(0),
      isBorderVisible: z.boolean()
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

export default IframeInfo;
