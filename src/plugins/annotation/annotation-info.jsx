import * as z from 'zod';
import React from 'react';
import { BEHAVIOR, INTENT } from './constants.js';
import cloneDeep from '../../utils/clone-deep.js';
import AnnotationIcon from './annotation-icon.jsx';
import AnnotationDisplay from './annotation-display.jsx';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import { couldAccessUrlFromRoom } from '../../utils/source-utils.js';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { validate } from '../../domain/validation.ts';

class AnnotationInfo {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'annotation';

  constructor(gfm) {
    this.gfm = gfm;
  }

  getDisplayName(t) {
    return t('annotation:name');
  }

  getIcon() {
    return <AnnotationIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.textImage];
  }

  async resolveDisplayComponent() {
    return await Promise.resolve(AnnotationDisplay);
  }

  async resolveEditorComponent() {
    return (await import('./annotation-editor.jsx')).default;
  }

  getDefaultContent() {
    return {
      title: '',
      text: '',
      behavior: BEHAVIOR.expandable,
      intent: INTENT.neutral,
      width: 100
    };
  }

  validateContent(content) {
    const schema = z.strictObject({
      title: z.string(),
      text: z.string(),
      behavior: z.enum(BEHAVIOR),
      intent: z.enum(INTENT),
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

    redactedContent.text = this.gfm.redactCdnResources(redactedContent.text, url =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    return redactedContent;
  }

  getCdnResources(content) {
    const cdnResources = [];

    cdnResources.push(...this.gfm.extractCdnResources(content.title));
    cdnResources.push(...this.gfm.extractCdnResources(content.text));

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default AnnotationInfo;
