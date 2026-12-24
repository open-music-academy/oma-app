import React from 'react';
import { cn } from 'cn';
import { Tooltip } from './tooltip.tsx';

// A row of small numbered cards, one selected and some marked as visited (the chapters, tests or exercises of a
// plugin); the cards wrap onto further rows with the same spacing between rows as between cards.

type Card = {
  label?: string;
  tooltip?: string;
};

type CardSelectorProps = {
  cards: Card[];
  selectedCardIndex: number;
  visitedCardIndices?: number[];
  treatSelectedCardAsVisited?: boolean;
  disabled?: boolean;
  onCardSelected: (index: number) => void;
};

const DEFAULT_CARD_SELECTOR_VISITED_CARD_INDICES: number[] = [];

function CardSelector({
  cards,
  selectedCardIndex,
  visitedCardIndices = DEFAULT_CARD_SELECTOR_VISITED_CARD_INDICES,
  treatSelectedCardAsVisited = false,
  disabled = false,
  onCardSelected
}: CardSelectorProps) {
  const renderCard = (card: Card, index: number) => {
    const isSelected = selectedCardIndex === index;
    const isVisited = visitedCardIndices.includes(index);
    const showAsSelected = !disabled && isSelected;
    const showAsVisited = !disabled && (isVisited || (treatSelectedCardAsVisited && isSelected));
    const classes = cn(
      'flex h-[30px] w-[20px] select-none items-center justify-center rounded-md border text-(length:--oma-font-size-xs)',
      disabled ? 'cursor-not-allowed text-disabled' : 'cursor-pointer hovered:border-primary',
      disabled && 'border-disabled',
      showAsSelected
        && 'border-primary [box-shadow:0_0_0_var(--oma-outline-width)_color-mix(in_srgb,var(--oma-primary)_20%,transparent)]',
      showAsVisited && !showAsSelected && 'border-[#c0cddd]',
      !disabled && !showAsSelected && !showAsVisited && 'border-border',
      disabled && 'bg-background-light',
      showAsVisited && 'bg-[#e1e7ef]',
      !disabled && !showAsVisited && 'bg-background-base'
    );

    return (
      <Tooltip title={card.tooltip} key={index}>
        <div className={classes} onClick={() => onCardSelected(index)}>
          {card.label}
        </div>
      </Tooltip>
    );
  };

  return (
    <div className="-mt-(--oma-control-spacing) -ml-(--oma-control-spacing) flex flex-wrap items-center *:mt-(--oma-control-spacing) *:ml-(--oma-control-spacing)">
      {cards.map(renderCard)}
    </div>
  );
}

export default CardSelector;
