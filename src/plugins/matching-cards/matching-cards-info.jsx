import * as z from 'zod';
import React from 'react';
import { SIZE } from './constants.js';
import cloneDeep from '../../utils/clone-deep.js';
import { PLUGIN_GROUP } from '../../domain/constants.js';
import MatchingCardsIcon from './matching-cards-icon.jsx';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.js';
import { createDefaultTile, getTilePairCountBySize } from './matching-cards-utils.js';
import { couldAccessUrlFromRoom, isInternalSourceType } from '../../utils/source-utils.js';
import { validate } from '../../domain/validation.ts';

class MatchingCardsInfo {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'matching-cards';

  constructor(gfm) {
    this.gfm = gfm;
  }

  getDisplayName(t) {
    return t('matchingCards:name');
  }

  getIcon() {
    return <MatchingCardsIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.interactive];
  }

  async resolveDisplayComponent() {
    return (await import('./matching-cards-display.jsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./matching-cards-editor.jsx')).default;
  }

  getDefaultContent() {
    const size = SIZE.threeByThree;
    const tilePairCount = getTilePairCountBySize(size);
    const tilePairs = Array.from({ length: tilePairCount }, () => [createDefaultTile(), createDefaultTile()]);

    return {
      size,
      tilePairs,
      width: 100
    };
  }

  validateContent(content) {
    const tileSchema = z.strictObject({
      text: z.string(),
      sourceUrl: z.string(),
      playbackRange: z.array(z.number().min(0).max(1))
    });
    const tilePairSchema = z.array(tileSchema).length(2);
    const allowedTilePairs = getTilePairCountBySize(content.size);

    const schema = z.strictObject({
      size: z.enum(SIZE),
      tilePairs: z.array(tilePairSchema).length(allowedTilePairs),
      width: z.number().min(0).max(100)
    });

    validate(content, schema);
  }

  cloneContent(content) {
    return cloneDeep(content);
  }

  redactContent(content, targetRoomId) {
    const redactedContent = cloneDeep(content);

    redactedContent.tilePairs.forEach(tilePair => {
      tilePair[0].text = this._redactTileText(tilePair[0].text, targetRoomId);
      tilePair[1].text = this._redactTileText(tilePair[1].text, targetRoomId);

      if (!couldAccessUrlFromRoom(tilePair[0].sourceUrl, targetRoomId)) {
        tilePair[0].sourceUrl = '';
      }

      if (!couldAccessUrlFromRoom(tilePair[1].sourceUrl, targetRoomId)) {
        tilePair[1].sourceUrl = '';
      }
    });

    return redactedContent;
  }

  _redactTileText(text, targetRoomId) {
    return this.gfm.redactCdnResources(text, url => (couldAccessUrlFromRoom(url, targetRoomId) ? url : ''));
  }

  getCdnResources(content) {
    const cdnResources = content.tilePairs
      .map(tilePair => {
        const pairResources = [
          ...this.gfm.extractCdnResources(tilePair[0].text),
          ...this.gfm.extractCdnResources(tilePair[1].text)
        ];

        if (isInternalSourceType({ url: tilePair[0].sourceUrl })) {
          pairResources.push(tilePair[0].sourceUrl);
        }

        if (isInternalSourceType({ url: tilePair[1].sourceUrl })) {
          pairResources.push(tilePair[1].sourceUrl);
        }

        return pairResources;
      })
      .flat();

    return [...new Set(cdnResources)].filter(cdnResource => cdnResource);
  }
}

export default MatchingCardsInfo;
