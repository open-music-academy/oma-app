import React from 'react';
import type { ReactNode } from 'react';
import classNames from 'classnames';
import { noop } from '../utils/noop.ts';

const FACE_TYPE = {
  front: 'front',
  back: 'back',
  standalone: 'standalone'
} as const;

type FlipCardFaceProps = {
  content?: ReactNode;
  color?: string;
  faceType?: (typeof FACE_TYPE)[keyof typeof FACE_TYPE];
  locked?: boolean;
  hidden?: boolean;
  highlighted?: boolean;
};

export function FlipCardFace({
  content = null,
  color = '',
  faceType = FACE_TYPE.standalone,
  locked = false,
  hidden = false,
  highlighted = false
}: FlipCardFaceProps) {
  const faceStyle = color ? { backgroundColor: color } : undefined;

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

type FlipCardProps = {
  flipped?: boolean;
  frontContent?: ReactNode;
  frontColor?: string;
  backContent?: ReactNode;
  backColor?: string;
  onClick?: () => void;
  locked?: boolean;
  highlighted?: boolean;
};

function FlipCard({
  flipped = false,
  frontContent = null,
  frontColor = '',
  backContent = null,
  backColor = '',
  onClick = noop,
  locked = false,
  highlighted = false
}: FlipCardProps) {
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
    <div className="relative perspective-[600px]" onClick={handleClick}>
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

export default FlipCard;
