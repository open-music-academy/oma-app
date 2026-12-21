import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { noop } from '../utils/noop.ts';

const FACE_TYPE = {
  front: 'front',
  back: 'back',
  standalone: 'standalone'
};

export function FlipCardFace({
  content = null,
  color = '',
  faceType = FACE_TYPE.standalone,
  locked = false,
  hidden = false,
  highlighted = false
}) {
  const faceStyle = color ? { backgroundColor: color } : null;

  const isFrontOrBack = faceType === FACE_TYPE.front || faceType === FACE_TYPE.back;
  const classes = classNames(
    'absolute flex h-full w-full select-none items-center overflow-hidden rounded-md backface-hidden',
    highlighted ? 'border-2 border-success' : 'border border-border-light',
    faceType === FACE_TYPE.back ? 'bg-[#9fb3cc]' : 'bg-white',
    faceType === FACE_TYPE.front && '[transform:rotateY(180deg)]',
    locked ? 'cursor-default' : isFrontOrBack && 'cursor-pointer',
    !locked && !highlighted && isFrontOrBack && 'hovered:border-border-dark'
  );

  return (
    <div className={classes} style={faceStyle}>
      <div className="m-auto">{content}</div>
      {/* Ensures card face is not revealed in browser print or screenshot tools */}
      {!!hidden && <div className="absolute inset-0 bg-inherit" />}
    </div>
  );
}

function FlipCard({
  flipped = false,
  frontContent = null,
  frontColor = '',
  backContent = null,
  backColor = '',
  onClick = noop,
  locked = false,
  highlighted = false
}) {
  const handleClick = () => {
    if (!locked) {
      onClick();
    }
  };

  const contentClasses = classNames(
    'relative h-full w-full transform-3d [transition:transform_0.8s]',
    flipped && '[transform:rotateY(180deg)]'
  );

  return (
    <div className="FlipCard relative perspective-[600px]" onClick={handleClick}>
      <div className={contentClasses}>
        <FlipCardFace
          content={backContent}
          color={backColor}
          locked={locked}
          hidden={flipped}
          faceType={FACE_TYPE.back}
        />
        <FlipCardFace
          content={frontContent}
          color={frontColor}
          locked={locked}
          hidden={!flipped}
          highlighted={highlighted}
          faceType={FACE_TYPE.front}
        />
      </div>
    </div>
  );
}

FlipCardFace.propTypes = {
  color: PropTypes.string,
  content: PropTypes.any,
  hidden: PropTypes.bool,
  highlighted: PropTypes.bool,
  faceType: PropTypes.oneOf(Object.values(FACE_TYPE)),
  locked: PropTypes.bool
};

FlipCard.propTypes = {
  backColor: PropTypes.string,
  backContent: PropTypes.any,
  flipped: PropTypes.bool,
  frontColor: PropTypes.string,
  frontContent: PropTypes.any,
  highlighted: PropTypes.bool,
  locked: PropTypes.bool,
  onClick: PropTypes.func
};

export default FlipCard;
