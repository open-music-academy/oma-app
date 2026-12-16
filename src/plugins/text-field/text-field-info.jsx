import * as z from 'zod';
import React from 'react';
import TextFieldIcon from './text-field-icon.jsx';
import { TEXT_FIELD_MODE } from './constants.js';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import { couldAccessUrlFromRoom } from '../../utils/source-utils.js';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { validate } from '../../domain/validation.ts';

class TextFieldInfo {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'text-field';

  allowsInput = true;

  constructor(gfm) {
    this.gfm = gfm;
  }

  getDisplayName(t) {
    return t('textField:name');
  }

  getIcon() {
    return <TextFieldIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.userInput];
  }

  async resolveDisplayComponent() {
    return (await import('./text-field-display.jsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./text-field-editor.jsx')).default;
  }

  getDefaultContent() {
    return {
      mode: TEXT_FIELD_MODE.singleLine,
      label: '',
      maxLength: 0,
      width: 100
    };
  }

  validateContent(content) {
    const schema = z.strictObject({
      mode: z.enum(TEXT_FIELD_MODE),
      label: z.string(),
      maxLength: z.int().min(0).max(Number.MAX_SAFE_INTEGER),
      width: z.int().min(0).max(100)
    });

    validate(content, schema);
  }

  cloneContent(content) {
    return cloneDeep(content);
  }

  redactContent(content, targetRoomId) {
    const redactedContent = cloneDeep(content);

    redactedContent.label = this.gfm.redactCdnResources(redactedContent.label, url =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    return redactedContent;
  }

  getCdnResources(content) {
    const cdnResources = [];

    cdnResources.push(...this.gfm.extractCdnResources(content.label));

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default TextFieldInfo;
