import * as z from 'zod';
import React from 'react';
import ListIcon from './list-icon.tsx';
import uniqueId from '../../utils/unique-id.ts';
import cloneDeep from '../../utils/clone-deep.ts';
import { PLUGIN_GROUP } from '../../domain/constants.ts';
// import { couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.ts';
import { validate } from '../../domain/validation.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';

const contentSchema = z.strictObject({
  csvData: z.array(z.any()),
  renderSearch: z.boolean(),
  listName: z.string()
});

// `csvData`: the header row (the labels, then track-title-n, bsb-url-n and track-url-n for each track) and the items
export type ListContent = Omit<z.infer<typeof contentSchema>, 'csvData'> & { csvData: string[][] };

class ListInfo implements PluginInfo<ListContent> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'benewagner/educandu-plugin-list';

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
    return t('benewagner/educandu-plugin-list:name');
  }

  getIcon() {
    return <ListIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.other];
  }

  async resolveDisplayComponent() {
    return (await import('./list-display.tsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./list-editor.tsx')).default;
  }

  getItemTemplateInputTemplate() {
    return {
      key: uniqueId.create(),
      label: '',
      value: ''
    };
  }

  getDefaultContent(): ListContent {
    return {
      csvData: [[]],
      listName: '',
      renderSearch: true
    };
  }

  validateContent(content: unknown) {
    validate(content, contentSchema);
  }

  cloneContent(content: ListContent) {
    return cloneDeep(content);
  }

  redactContent(content: ListContent) {
    const redactedContent = cloneDeep(content);
    return redactedContent;
  }

  getCdnResources(content: ListContent) {
    const headers = content.csvData[0];
    const items = cloneDeep(content.csvData.slice(1));
    for (let i = 0; i < items.length; i += 1) {
      const elem = items[i];
      for (let index = 0; index < elem.length; index += 1) {
        const value = elem[index];
        if (typeof value === 'string' && value.startsWith('https://cdn.openmusic.academy/')) {
          items[i][index] = value.replace('https://cdn.openmusic.academy/', 'cdn://');
        }
      }
    }
    const cdnUrlIndices = headers
      .map((header, index) => (header.startsWith('track-url-') ? index : 0))
      .filter(index => index > 0);
    const cdnResources: string[] = [];
    for (const item of items) {
      for (const index of cdnUrlIndices) {
        if (item[index]) {
          item[index] = `![](${item[index]})`;
          cdnResources.push(item[index]);
        }
      }
    }
    // console.log(cdnResources);
    return this.gfm.extractCdnResources(cdnResources.join(' '));
  }
}

export default ListInfo;
