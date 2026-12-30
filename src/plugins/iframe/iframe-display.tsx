import React from 'react';
import classNames from 'classnames';
import { contentWidthClassName } from '../../components/utility-classes.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { IframeContent } from './iframe-info.tsx';

function IframeDisplay({ content }: SectionDisplayProps<IframeContent>) {
  return (
    <div>
      <iframe
        src={content.url}
        style={{ height: `${content.height}px` }}
        className={classNames(
          'mx-auto my-0 block',
          content.isBorderVisible ? '[border:1px_solid_var(--oma-border-dark)]' : '[border:none]',
          contentWidthClassName(content.width || 100)
        )}
      />
    </div>
  );
}

export default IframeDisplay;
