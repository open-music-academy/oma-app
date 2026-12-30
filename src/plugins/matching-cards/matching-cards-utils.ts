import { SIZE } from './constants.ts';
import uniqueId from '../../utils/unique-id.ts';
import { shuffleItems } from '../../utils/array-utils.ts';
import type { MatchingCardsContent } from './matching-cards-info.tsx';

type TilePairs = MatchingCardsContent['tilePairs'];

type Tile = TilePairs[number][number];

// A tile in the game: the key of its pair tells which two match
export type KeyedTile = Tile & { key: string; pairKey: string };

export const createDefaultTile = (): Tile => ({
  text: '',
  sourceUrl: '',
  playbackRange: [0, 1]
});

export const getTilePairCountBySize = (size: MatchingCardsContent['size']) => {
  switch (size) {
    case SIZE.threeByThree:
      return 4;
    case SIZE.fourByFour:
      return 8;
    default:
      throw Error(`Unsupported size '${size}'`);
  }
};

export const resizeTilePairs = (oldTilePairs: TilePairs, newSize: MatchingCardsContent['size']): TilePairs => {
  const length = getTilePairCountBySize(newSize);
  const newTilePairs = Array.from(
    { length },
    (_, index) => oldTilePairs[index] || [createDefaultTile(), createDefaultTile()]
  );

  return newTilePairs;
};

export const getRandomizedTilesFromPairs = (tilePairs: TilePairs): KeyedTile[] => {
  const tilesWithKeys = tilePairs
    .map(tilePair => {
      const pairKey = uniqueId.create();
      return [
        {
          ...tilePair[0],
          key: uniqueId.create(),
          pairKey
        },
        {
          ...tilePair[1],
          key: uniqueId.create(),
          pairKey
        }
      ];
    })
    .flat();

  return shuffleItems(tilesWithKeys);
};
