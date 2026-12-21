import React from 'react';
import { Tooltip } from './tooltip.tsx';
import PropTypes from 'prop-types';
import classNames from 'classnames';

const DEFAULT_CARD_SELECTOR_VISITED_CARD_INDICES = [];

function CardSelector({
  cards,
  selectedCardIndex,
  visitedCardIndices = DEFAULT_CARD_SELECTOR_VISITED_CARD_INDICES,
  treatSelectedCardAsVisited = false,
  disabled = false,
  onCardSelected
}) {
  const renderCard = (card, index) => {
    const isSelected = selectedCardIndex === index;
    const isVisited = visitedCardIndices.includes(index);
    const showAsSelected = !disabled && isSelected;
    const showAsVisited = !disabled && (isVisited || (treatSelectedCardAsVisited && isSelected));
    const classes = classNames(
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

  return <div className="CardSelector flex flex-wrap items-center">{cards.map(renderCard)}</div>;
}

CardSelector.propTypes = {
  cards: PropTypes.arrayOf(
    PropTypes.shape({
      label: PropTypes.string,
      tooltip: PropTypes.string
    })
  ).isRequired,
  disabled: PropTypes.bool,
  onCardSelected: PropTypes.func.isRequired,
  selectedCardIndex: PropTypes.number.isRequired,
  treatSelectedCardAsVisited: PropTypes.bool,
  visitedCardIndices: PropTypes.arrayOf(PropTypes.number)
};

export default CardSelector;
