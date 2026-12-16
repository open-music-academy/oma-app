import * as z from 'zod';
import React from 'react';
import EmbeddedHtmlIcon from './embedded-html-icon.jsx';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import { couldAccessUrlFromRoom } from '../../utils/source-utils.js';
import { validate } from '../../domain/validation.ts';

const CDN_URL_REGEX = /cdn:\/\/[^\s"'>]+/g;

class EmbeddedHtmlInfo {
  static typeName = 'musikisum/educandu-plugin-embedded-html';

  allowsInput = false;

  getDisplayName(t) {
    return t('musikisum/educandu-plugin-embedded-html:name');
  }

  getIcon() {
    return <EmbeddedHtmlIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.other];
  }

  async resolveDisplayComponent() {
    return (await import('./embedded-html-display.jsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./embedded-html-editor.jsx')).default;
  }

  getDefaultContent() {
    return {
      html: '',
      css: '',
      cssOriginal: null,
      js: '',
      width: 100,
      height: 600
    };
  }

  validateContent(content) {
    const schema = z.strictObject({
      html: z.string(),
      css: z.string(),
      cssOriginal: z.string().min(1).nullable(),
      js: z.string(),
      width: z.number().min(0).max(100),
      height: z.number().min(50)
    });

    validate(content, schema);
  }

  cloneContent(content) {
    return cloneDeep(content);
  }

  redactContent(content, targetRoomId) {
    const redactedContent = cloneDeep(content);

    const redact = text => text.replace(CDN_URL_REGEX, url => (couldAccessUrlFromRoom(url, targetRoomId) ? url : ''));

    redactedContent.html = redact(redactedContent.html);
    redactedContent.css = redact(redactedContent.css);

    return redactedContent;
  }

  getCdnResources(content) {
    return [...(content.html.match(CDN_URL_REGEX) || []), ...(content.css.match(CDN_URL_REGEX) || [])];
  }
}

export default EmbeddedHtmlInfo;
