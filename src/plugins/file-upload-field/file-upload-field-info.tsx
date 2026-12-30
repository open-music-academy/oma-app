import * as z from 'zod';
import React from 'react';
import cloneDeep from '../../utils/clone-deep.ts';
import { PLUGIN_GROUP } from '../../domain/constants.ts';
import FileUploadFieldIcon from './file-upload-field-icon.tsx';
import { MAXIMUM_ALLOWED_UPLOAD_FILE_COUNT } from './constants.ts';
import { couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.ts';
import { validate } from '../../domain/validation.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';

const contentSchema = z.strictObject({
  label: z.string(),
  maxCount: z.int().min(1).max(MAXIMUM_ALLOWED_UPLOAD_FILE_COUNT),
  width: z.int().min(0).max(100),
  allowDragAndDrop: z.boolean()
});

export type FileUploadFieldContent = z.infer<typeof contentSchema>;

class FileUploadFieldInfo implements PluginInfo<FileUploadFieldContent> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'file-upload-field';

  allowsInput = true;

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
    return t('fileUploadField:name');
  }

  getIcon() {
    return <FileUploadFieldIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.userInput];
  }

  async resolveDisplayComponent() {
    return (await import('./file-upload-field-display.tsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./file-upload-field-editor.tsx')).default;
  }

  getDefaultContent(): FileUploadFieldContent {
    return {
      label: '',
      maxCount: 1,
      width: 100,
      allowDragAndDrop: true
    };
  }

  validateContent(content: unknown) {
    validate(content, contentSchema);
  }

  cloneContent(content: FileUploadFieldContent) {
    return cloneDeep(content);
  }

  redactContent(content: FileUploadFieldContent, targetRoomId: string | null) {
    const redactedContent = cloneDeep(content);

    redactedContent.label = this.gfm.redactCdnResources(redactedContent.label, (url: string) =>
      couldAccessUrlFromRoom(url, targetRoomId) ? url : ''
    );

    return redactedContent;
  }

  getCdnResources(content: FileUploadFieldContent) {
    const cdnResources: string[] = [];

    cdnResources.push(...this.gfm.extractCdnResources(content.label));

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default FileUploadFieldInfo;
