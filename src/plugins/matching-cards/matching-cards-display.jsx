import classNames from 'classnames';
import { SIZE } from './constants.js';
import { Tooltip } from '../../components/tooltip.tsx';
import { Button } from '../../components/ui/button.tsx';
import { useTranslation } from 'react-i18next';
import { useIsMounted } from '../../ui/hooks.js';
import { IconArrowBackUp } from '../../components/icons/icons.tsx';
import React, { useEffect, useState } from 'react';
import FlipCard from '../../components/flip-card.jsx';
import { sectionDisplayProps } from '../../ui/default-prop-types.js';
import { getRandomizedTilesFromPairs } from './matching-cards-utils.js';
import MatchingCardsTileDisplay from './matching-cards-tile-display.jsx';
import { contentWidthClassName } from '../../components/utility-classes.ts';

function MatchingCardsDisplay({ content }) {
  const { size, tilePairs, width } = content;
  const { t } = useTranslation('matchingCards');

  const isMounted = useIsMounted();
  const [tiles, setTiles] = useState([]);
  const [playingTileKey, setPlayingTileKey] = useState(null);
  const [matchedTilePairKeys, setMatchedTilePairKeys] = useState([]);
  const [currentlyFlippedTiles, setCurrentlyFlippedTiles] = useState([]);

  useEffect(() => {
    setMatchedTilePairKeys([]);
    setCurrentlyFlippedTiles([]);
    setTiles(getRandomizedTilesFromPairs(tilePairs));
  }, [tilePairs]);

  const gridClasses = classNames(
    'MatchingCardsDisplay-grid',
    contentWidthClassName(width),
    'mx-auto my-0 grid aspect-[1] gap-2.5 rounded-md bg-background-light p-2.5',
    {
      'MatchingCardsDisplay-grid--3x3 grid-cols-[repeat(3,1fr)] grid-rows-[repeat(3,1fr)]': size === SIZE.threeByThree
    },
    {
      'MatchingCardsDisplay-grid--4x4 grid-cols-[repeat(4,1fr)] grid-rows-[repeat(4,1fr)]': size === SIZE.fourByFour
    }
  );

  const handleTileClick = tile => {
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

  const handleTogglePlayMediaInTile = (event, tileKey) => {
    event.stopPropagation();
    setPlayingTileKey(playingTileKey === tileKey ? null : tileKey);
  };

  useEffect(() => {
    const lastFlippedTile = currentlyFlippedTiles[currentlyFlippedTiles.length - 1];
    const wasMatched = lastFlippedTile && matchedTilePairKeys.includes(lastFlippedTile.pairKey);

    setPlayingTileKey(lastFlippedTile && !wasMatched ? lastFlippedTile.key : null);
  }, [currentlyFlippedTiles, matchedTilePairKeys]);

  const renderTile = (tile, index) => {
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
    <div className="MatchingCardsDisplay flex flex-col">
      <div className={gridClasses}>{tiles.map(renderTile)}</div>
      <Tooltip title={t('common:reset')}>
        <Button
          aria-label="Reset"
          variant="outline"
          onClick={handleResetClick}
          className="MatchingCardsDisplay-resetButton mx-auto mt-[15px] mb-0 block rounded-full"
          size="icon"
        >
          <IconArrowBackUp />
        </Button>
      </Tooltip>
    </div>
  );
}

MatchingCardsDisplay.propTypes = {
  ...sectionDisplayProps
};

export default MatchingCardsDisplay;
