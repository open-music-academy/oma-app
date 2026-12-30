import * as z from 'zod';
import React from 'react';
import { SIZE } from './constants.ts';
import cloneDeep from '../../utils/clone-deep.ts';
import { PLUGIN_GROUP } from '../../domain/constants.ts';
import MatchingCardsIcon from './matching-cards-icon.tsx';
import GithubFlavoredMarkdown from '../../common/github-flavored-markdown.ts';
import { createDefaultTile, getTilePairCountBySize } from './matching-cards-utils.ts';
import { couldAccessUrlFromRoom, isInternalSourceType } from '../../utils/source-utils.ts';
import { validate } from '../../domain/validation.ts';
import type { TFunction } from 'i18next';
import type { PluginInfo } from '../plugin-types.ts';

const contentSchema = z.strictObject({
  size: z.enum(SIZE),
  tilePairs: z.array(
    z
      .array(
        z.strictObject({
          text: z.string(),
          sourceUrl: z.string(),
          playbackRange: z.array(z.number().min(0).max(1))
        })
      )
      .length(2)
  ),
  width: z.number().min(0).max(100)
});

export type MatchingCardsContent = z.infer<typeof contentSchema>;

class MatchingCardsInfo implements PluginInfo<MatchingCardsContent> {
  static dependencies = [GithubFlavoredMarkdown];

  static typeName = 'matching-cards';

  gfm: GithubFlavoredMarkdown;

  constructor(gfm: GithubFlavoredMarkdown) {
    this.gfm = gfm;
  }

  getDisplayName(t: TFunction) {
    return t('matchingCards:name');
  }

  getIcon() {
    return <MatchingCardsIcon />;
  }

  getGroups() {
    return [PLUGIN_GROUP.interactive];
  }

  async resolveDisplayComponent() {
    return (await import('./matching-cards-display.tsx')).default;
  }

  async resolveEditorComponent() {
    return (await import('./matching-cards-editor.tsx')).default;
  }

  getDefaultContent(): MatchingCardsContent {
    const size = SIZE.threeByThree;
    const tilePairCount = getTilePairCountBySize(size);
    const tilePairs = Array.from({ length: tilePairCount }, () => [createDefaultTile(), createDefaultTile()]);

    return {
      size,
      tilePairs,
      width: 100
    };
  }

  validateContent(content: unknown) {
    // The size decides how many pairs there are
    const pairCount = getTilePairCountBySize((content as MatchingCardsContent).size);
    const exactSchema = contentSchema.extend({ tilePairs: contentSchema.shape.tilePairs.length(pairCount) });

    validate(content, exactSchema);
  }

  cloneContent(content: MatchingCardsContent) {
    return cloneDeep(content);
  }

  redactContent(content: MatchingCardsContent, targetRoomId: string | null) {
    const redactedContent: MatchingCardsContent = cloneDeep(content);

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

  _redactTileText(text: string, targetRoomId: string | null): string {
    return this.gfm.redactCdnResources(text, (url: string) => (couldAccessUrlFromRoom(url, targetRoomId) ? url : ''));
  }

  getCdnResources(content: MatchingCardsContent) {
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
