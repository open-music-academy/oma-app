import classNames from 'classnames';
import { SIZE } from './constants.ts';
import { Tooltip } from '../../components/tooltip.tsx';
import { Button } from '../../components/ui/button.tsx';
import { useTranslation } from 'react-i18next';
import { useIsMounted } from '../../ui/hooks.js';
import { IconArrowBackUp } from '../../components/icons/icons.tsx';
import React, { useEffect, useState } from 'react';
import FlipCard from '../../components/flip-card.tsx';
import { getRandomizedTilesFromPairs } from './matching-cards-utils.ts';
import type { KeyedTile } from './matching-cards-utils.ts';
import MatchingCardsTileDisplay from './matching-cards-tile-display.tsx';
import { contentWidthClassName } from '../../components/utility-classes.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { MatchingCardsContent } from './matching-cards-info.tsx';
import type { MouseEvent } from 'react';

function MatchingCardsDisplay({ content }: SectionDisplayProps<MatchingCardsContent>) {
  const { size, tilePairs, width } = content;
  const { t } = useTranslation('matchingCards');

  const isMounted = useIsMounted();
  const [tiles, setTiles] = useState<KeyedTile[]>([]);
  const [playingTileKey, setPlayingTileKey] = useState<string | null>(null);
  const [matchedTilePairKeys, setMatchedTilePairKeys] = useState<string[]>([]);
  const [currentlyFlippedTiles, setCurrentlyFlippedTiles] = useState<KeyedTile[]>([]);

  useEffect(() => {
    setMatchedTilePairKeys([]);
    setCurrentlyFlippedTiles([]);
    setTiles(getRandomizedTilesFromPairs(tilePairs));
  }, [tilePairs]);

  const gridClasses = classNames(
    contentWidthClassName(width),
    'mx-auto my-0 grid aspect-[1] gap-2.5 rounded-md bg-background-light p-2.5',
    {
      'grid-cols-[repeat(3,1fr)] grid-rows-[repeat(3,1fr)]': size === SIZE.threeByThree
    },
    {
      'grid-cols-[repeat(4,1fr)] grid-rows-[repeat(4,1fr)]': size === SIZE.fourByFour
    }
  );

  const handleTileClick = (tile: KeyedTile) => {
    let hasJustMatched = false;

    switch (currentlyFlippedTiles.length) {
      case 0:
        setCurrentlyFlippedTiles([tile]);
        break;
      case 1:
        setCurrentlyFlippedTiles([currentlyFlippedTiles[0], tile]);
        hasJustMatched = currentlyFlippedTiles[0].pairKey === tile.pairKey;
        break;
      case 2:
        if (tile.key === currentlyFlippedTiles[0].key || tile.key === currentlyFlippedTiles[1].key) {
          setCurrentlyFlippedTiles([]);
        } else {
          setCurrentlyFlippedTiles([tile]);
        }
        break;
      default:
        break;
    }

    if (hasJustMatched) {
      setTimeout(() => {
        if (isMounted.current) {
          setMatchedTilePairKeys(prevState => [...prevState, tile.pairKey]);
        }
      }, 500);
    }
  };

  const handleResetClick = () => {
    setMatchedTilePairKeys([]);
    setCurrentlyFlippedTiles([]);
    setTimeout(() => {
      if (isMounted.current) {
        setTiles(getRandomizedTilesFromPairs(tilePairs));
      }
    }, 500);
  };

  const handleTogglePlayMediaInTile = (event: MouseEvent, tileKey: string) => {
    event.stopPropagation();
    setPlayingTileKey(playingTileKey === tileKey ? null : tileKey);
  };

  useEffect(() => {
    const lastFlippedTile = currentlyFlippedTiles[currentlyFlippedTiles.length - 1];
    const wasMatched = lastFlippedTile && matchedTilePairKeys.includes(lastFlippedTile.pairKey);

    setPlayingTileKey(lastFlippedTile && !wasMatched ? lastFlippedTile.key : null);
  }, [currentlyFlippedTiles, matchedTilePairKeys]);

  const renderTile = (tile: KeyedTile, index: number) => {
    const elementsToRender = [];
    const isFlipped = currentlyFlippedTiles.includes(tile);
    const isSingleFlipped = isFlipped && currentlyFlippedTiles.length === 1;
    const wasMatched = matchedTilePairKeys.includes(tile.pairKey);
    const reserveCentralSpace = size === SIZE.threeByThree && index === 4;

    if (reserveCentralSpace) {
      elementsToRender.push(<div key="emptyTile" />);
    }

    elementsToRender.push(
      <FlipCard
        key={tile.key}
        flipped={isFlipped || wasMatched}
        locked={isSingleFlipped}
        highlighted={wasMatched}
        frontContent={
          <MatchingCardsTileDisplay
            text={tile.text}
            sourceUrl={tile.sourceUrl}
            playbackRange={tile.playbackRange}
            playMedia={playingTileKey === tile.key}
            canTogglePlayMedia
            onTogglePlayMedia={event => handleTogglePlayMediaInTile(event, tile.key)}
          />
        }
        onClick={() => handleTileClick(tile)}
      />
    );

    return elementsToRender;
  };

  return (
    <div className="flex flex-col">
      <div className={gridClasses}>{tiles.map(renderTile)}</div>
      <Tooltip title={t('common:reset')}>
        <Button
          aria-label="Reset"
          variant="outline"
          onClick={handleResetClick}
          className="mx-auto mt-[15px] mb-0 block rounded-full"
          size="icon"
        >
          <IconArrowBackUp />
        </Button>
      </Tooltip>
    </div>
  );
}

export default MatchingCardsDisplay;
