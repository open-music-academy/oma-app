import * as z from 'zod';
import React from 'react';
import SeparatorIcon from './separator-icon.jsx';
import cloneDeep from '../../utils/clone-deep.js';
import SeparatorDisplay from './separator-display.jsx';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import { COLOR_INTENSITY, TITLE_POSITION } from './constants.js';
import { couldAccessUrlFromRoom } from '../../utils/source-utils.js';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { validate } from '../../domain/validation.ts';

class SeparatorInfo {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'separator';

  constructor(gfm) {
    this.gfm = gfm;
  }

  getDisplayName(t) {
    return t('separator:name');
  }

  getIcon() {
    return <SeparatorIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.textImage];
  }

  async resolveDisplayComponent() {
    return await Promise.resolve(SeparatorDisplay);
  }

  async resolveEditorComponent() {
    return (await import('./separator-editor.jsx')).default;
  }

  getDefaultContent() {
    return {
      title: '',
      titlePosition: TITLE_POSITION.center,
      colorIntensity: COLOR_INTENSITY.normal,
      width: 100
    };
  }

  validateContent(content) {
    const schema = z.strictObject({
      title: z.string(),
      titlePosition: z.enum(TITLE_POSITION),
      colorIntensity: z.enum(COLOR_INTENSITY),
      width: z.number().min(0).max(100)
    });

    validate(content, schema);
  }

  cloneContent(content) {
    return cloneDeep(content);
  }

  redactContent(content, targetRoomId) {
    const redactedContent = cloneDeep(content);

    redactedContent.title = this.gfm.redactCdnResources(redactedContent.title, url =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    return redactedContent;
  }

  getCdnResources(content) {
    const cdnResources = [];

    cdnResources.push(...this.gfm.extractCdnResources(content.title));

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default SeparatorInfo;
