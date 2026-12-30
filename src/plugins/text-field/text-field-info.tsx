import * as z from 'zod';
import React from 'react';
import TextFieldIcon from './text-field-icon.tsx';
import { TEXT_FIELD_MODE } from './constants.ts';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import { couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { validate } from '../../domain/validation.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';
import type { TextFieldInputData } from './text-field-display.tsx';

const contentSchema = z.strictObject({
  mode: z.enum(TEXT_FIELD_MODE),
  label: z.string(),
  maxLength: z.int().min(0).max(Number.MAX_SAFE_INTEGER),
  width: z.int().min(0).max(100)
});

export type TextFieldContent = z.infer<typeof contentSchema>;

class TextFieldInfo implements PluginInfo<TextFieldContent, TextFieldInputData> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'text-field';

  allowsInput = true;

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
    return t('textField:name');
  }

  getIcon() {
    return <TextFieldIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.userInput];
  }

  async resolveDisplayComponent() {
    return (await import('./text-field-display.tsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./text-field-editor.tsx')).default;
  }

  getDefaultContent(): TextFieldContent {
    return {
      mode: TEXT_FIELD_MODE.singleLine,
      label: '',
      maxLength: 0,
      width: 100
    };
  }

  validateContent(content: unknown) {
    validate(content, contentSchema);
  }

  cloneContent(content: TextFieldContent) {
    return cloneDeep(content);
  }

  redactContent(content: TextFieldContent, targetRoomId: string | null) {
    const redactedContent = cloneDeep(content);

    redactedContent.label = this.gfm.redactCdnResources(redactedContent.label, (url: string) =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    return redactedContent;
  }

  getCdnResources(content: TextFieldContent) {
    const cdnResources: string[] = [];

    cdnResources.push(...this.gfm.extractCdnResources(content.label));

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default TextFieldInfo;
