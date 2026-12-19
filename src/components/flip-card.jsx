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

  const classes = classNames(
    'FlipCard-face',
    { 'FlipCard-face--front': faceType === FACE_TYPE.front },
    { 'FlipCard-face--back': faceType === FACE_TYPE.back },
    { 'is-locked': locked },
    { 'is-highlighted': highlighted }
  );

  return (
    <div className={classes} style={faceStyle}>
      <div className="FlipCard-faceContent">{content}</div>
      {/* Ensures card face is not revealed in browser print or screenshot tools */}
      {!!hidden && <div className="FlipCard-hiddenOverlay" />}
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

  const contentClasses = classNames('FlipCard-content', { 'is-flipped': flipped }, { 'is-highlighted': highlighted });

  return (
    <div className="FlipCard" onClick={handleClick}>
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
