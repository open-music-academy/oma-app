import * as z from 'zod';
import React from 'react';
import EmbeddedHtmlIcon from './embedded-html-icon.tsx';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import { couldAccessUrlFromRoom } from '../../utils/source-utils.ts';
import { validate } from '../../domain/validation.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';

const contentSchema = z.strictObject({
  html: z.string(),
  css: z.string(),
  cssOriginal: z.string().min(1).nullable(),
  js: z.string(),
  width: z.number().min(0).max(100),
  height: z.number().min(50)
});

export type EmbeddedHtmlContent = z.infer<typeof contentSchema>;

const CDN_URL_REGEX = /cdn:\/\/[^\s"'>]+/g;

class EmbeddedHtmlInfo implements PluginInfo<EmbeddedHtmlContent> {
  static typeName = 'musikisum/educandu-plugin-embedded-html';

  allowsInput = false;

  getDisplayName(t: TFunction) {
    return t('musikisum/educandu-plugin-embedded-html:name');
  }

  getIcon() {
    return <EmbeddedHtmlIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.other];
  }

  async resolveDisplayComponent() {
    return (await import('./embedded-html-display.tsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./embedded-html-editor.tsx')).default;
  }

  getDefaultContent(): EmbeddedHtmlContent {
    return {
      html: '',
      css: '',
      cssOriginal: null,
      js: '',
      width: 100,
      height: 600
    };
  }

  validateContent(content: unknown) {
    validate(content, contentSchema);
  }

  cloneContent(content: EmbeddedHtmlContent) {
    return cloneDeep(content);
  }

  redactContent(content: EmbeddedHtmlContent, targetRoomId: string | null) {
    const redactedContent = cloneDeep(content);

    const redact = (text: string) =>
      text.replace(CDN_URL_REGEX, url => (couldAccessUrlFromRoom(url, targetRoomId) ? url : ''));

    redactedContent.html = redact(redactedContent.html);
    redactedContent.css = redact(redactedContent.css);

    return redactedContent;
  }

  getCdnResources(content: EmbeddedHtmlContent) {
    return [...(content.html.match(CDN_URL_REGEX) || []), ...(content.css.match(CDN_URL_REGEX) || [])];
  }
}

export default EmbeddedHtmlInfo;
