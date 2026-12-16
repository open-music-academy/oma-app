import * as z from 'zod';
import React from 'react';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import FileUploadFieldIcon from './file-upload-field-icon.jsx';
import { MAXIMUM_ALLOWED_UPLOAD_FILE_COUNT } from './constants.js';
import { couldAccessUrlFromRoom } from '../../utils/source-utils.js';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { validate } from '../../domain/validation.ts';

class FileUploadFieldInfo {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'file-upload-field';

  allowsInput = true;

  constructor(gfm) {
    this.gfm = gfm;
  }

  getDisplayName(t) {
    return t('fileUploadField:name');
  }

  getIcon() {
    return <FileUploadFieldIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.userInput];
  }

  async resolveDisplayComponent() {
    return (await import('./file-upload-field-display.jsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./file-upload-field-editor.jsx')).default;
  }

  getDefaultContent() {
    return {
      label: '',
      maxCount: 1,
      width: 100,
      allowDragAndDrop: true
    };
  }

  validateContent(content) {
    const schema = z.strictObject({
      label: z.string(),
      maxCount: z.int().min(1).max(MAXIMUM_ALLOWED_UPLOAD_FILE_COUNT),
      width: z.int().min(0).max(100),
      allowDragAndDrop: z.boolean()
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

export default FileUploadFieldInfo;
