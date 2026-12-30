import React from 'react';
import cloneDeep from '../../utils/clone-deep.js';
import SelectFieldIcon from './select-field-icon.tsx';
import { PLUGIN_GROUP } from '../../domain/constants.ts';
import { couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { createDefaultContent, validateContent } from './select-field-utils.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';
import type { SelectFieldContent } from './select-field-utils.ts';
import type { SelectFieldInputData } from './select-field-display.tsx';

class SelectFieldInfo implements PluginInfo<SelectFieldContent, SelectFieldInputData> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'select-field';

  allowsInput = true;

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
    return t('selectField:name');
  }

  getIcon() {
    return <SelectFieldIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.userInput];
  }

  async resolveDisplayComponent() {
    return (await import('./select-field-display.tsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./select-field-editor.tsx')).default;
  }

  getDefaultContent(): SelectFieldContent {
    return createDefaultContent();
  }

  validateContent(content: unknown) {
    validateContent(content);
  }

  cloneContent(content: SelectFieldContent) {
    return cloneDeep(content);
  }

  redactContent(content: SelectFieldContent, targetRoomId: string | null) {
    const redactedContent = cloneDeep(content);

    redactedContent.label = this.gfm.redactCdnResources(redactedContent.label, (url: string) =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    for (const item of redactedContent.items) {
      item.text = this.gfm.redactCdnResources(item.text, (url: string) =>
        couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
      );
    }

    return redactedContent;
  }

  getCdnResources(content: SelectFieldContent) {
    const cdnResources: string[] = [];

    cdnResources.push(...this.gfm.extractCdnResources(content.label));

    for (const item of content.items) {
      cdnResources.push(...this.gfm.extractCdnResources(item.text));
    }

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default SelectFieldInfo;
