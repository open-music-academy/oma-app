import React from 'react';
import classNames from 'classnames';
import Markdown from '../../components/markdown.tsx';
import { COLOR_INTENSITY, TITLE_POSITION } from './constants.ts';
import { contentWidthClassName } from '../../components/utility-classes.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { SeparatorContent } from './separator-info.tsx';

function SeparatorDisplay({ content }: SectionDisplayProps<SeparatorContent>) {
  const { title, titlePosition, colorIntensity, width } = content;

  const isTitleLeft = !!title && titlePosition === TITLE_POSITION.left;
  const isTitleRight = !!title && titlePosition === TITLE_POSITION.right;

  const separatorClasses = classNames(
    'mx-auto my-0 grid items-center',
    contentWidthClassName(width),
    { 'grid-cols-[1fr_1fr]': !title },
    { 'grid-cols-[50px_auto_1fr]': isTitleLeft },
    { 'grid-cols-[1fr_auto_50px]': isTitleRight },
    { 'grid-cols-[1fr_auto_1fr]': !!title && !isTitleLeft && !isTitleRight }
  );

  const isLineLight = colorIntensity === COLOR_INTENSITY.light;
  const isLineDark = colorIntensity === COLOR_INTENSITY.dark;

  const separatorLineClasses = classNames(
    'h-px',
    { 'bg-border-light': isLineLight },
    { 'bg-border-dark': isLineDark },
    { 'bg-border': !isLineLight && !isLineDark }
  );

  return (
    <div className={separatorClasses}>
      <div className={separatorLineClasses} />
      {!!title && (
        <div className="mx-2.5 my-0 text-foreground">
          <Markdown>{title}</Markdown>
        </div>
      )}
      <div className={separatorLineClasses} />
    </div>
  );
}

export default SeparatorDisplay;
