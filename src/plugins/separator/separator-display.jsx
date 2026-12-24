import React from 'react';
import classNames from 'classnames';
import Markdown from '../../components/markdown.tsx';
import { COLOR_INTENSITY, TITLE_POSITION } from './constants.js';
import { sectionDisplayProps } from '../../ui/default-prop-types.js';
import { contentWidthClassName } from '../../components/utility-classes.ts';

function SeparatorDisplay({ content }) {
  const { title, titlePosition, colorIntensity, width } = content;

  const isTitleLeft = !!title && titlePosition === TITLE_POSITION.left;
  const isTitleRight = !!title && titlePosition === TITLE_POSITION.right;

  const separatorClasses = classNames(
    'SeparatorDisplay',
    'mx-auto my-0 grid items-center',
    contentWidthClassName(width),
    { 'SeparatorDisplay--noTitle grid-cols-[1fr_1fr]': !title },
    { 'SeparatorDisplay--titleLeft grid-cols-[50px_auto_1fr]': isTitleLeft },
    { 'SeparatorDisplay--titleRight grid-cols-[1fr_auto_50px]': isTitleRight },
    { 'grid-cols-[1fr_auto_1fr]': !!title && !isTitleLeft && !isTitleRight }
  );

  const isLineLight = colorIntensity === COLOR_INTENSITY.light;
  const isLineDark = colorIntensity === COLOR_INTENSITY.dark;

  const separatorLineClasses = classNames(
    'SeparatorDisplay-line',
    'h-px',
    { 'SeparatorDisplay-line--light bg-border-light': isLineLight },
    { 'SeparatorDisplay-line--dark bg-border-dark': isLineDark },
    { 'bg-border': !isLineLight && !isLineDark }
  );

  return (
    <div className={separatorClasses}>
      <div className={separatorLineClasses} />
      {!!title && (
        <div className="SeparatorDisplay-title mx-2.5 my-0 text-foreground">
          <Markdown>{title}</Markdown>
        </div>
      )}
      <div className={separatorLineClasses} />
    </div>
  );
}

SeparatorDisplay.propTypes = {
  ...sectionDisplayProps
};

export default SeparatorDisplay;
