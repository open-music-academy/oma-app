import React from 'react';
import classNames from 'classnames';
import { IMAGE_POSITION } from './constants.js';
import Markdown from '../../components/markdown.jsx';
import ClientConfig from '../../bootstrap/client-config.js';
import { getAccessibleUrl } from '../../utils/source-utils.js';
import { useService } from '../../components/container-context.js';
import CopyrightNotice from '../../components/copyright-notice.jsx';
import { sectionDisplayProps } from '../../ui/default-prop-types.js';
import { contentWidthClassName } from '../../components/utility-classes.ts';

export default function MarkdownWithImageDisplay({ content }) {
  const clientConfig = useService(ClientConfig);
  const { text, textOffsetInEm, width, image } = content;

  const imageSrc = getAccessibleUrl({ url: image.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });

  const isImageLeft = image.position === IMAGE_POSITION.left;
  const isImageRight = image.position === IMAGE_POSITION.right;
  const imageWrapperClasses = classNames(
    'MarkdownWithImageDisplay-imageWrapper',
    contentWidthClassName(image.width),
    'pt-[0.5em] pb-[1em] phone:px-0',
    { 'MarkdownWithImageDisplay-imageWrapper--left float-left pr-[2em] pl-0': isImageLeft },
    { 'MarkdownWithImageDisplay-imageWrapper--right float-right pr-0 pl-[2em]': isImageRight },
    { 'px-[2em]': !isImageLeft && !isImageRight }
  );

  return (
    <div className={`MarkdownWithImageDisplay mx-auto my-0 ${contentWidthClassName(width)} flow-root phone:grid`}>
      <div className={imageWrapperClasses}>
        <img src={imageSrc} className="MarkdownWithImageDisplay-image block w-full" />
        {!!image.copyrightNotice && <CopyrightNotice value={image.copyrightNotice} />}
      </div>
      <Markdown style={{ paddingTop: `${textOffsetInEm}em` }} renderAnchors>
        {text}
      </Markdown>
    </div>
  );
}

MarkdownWithImageDisplay.propTypes = {
  ...sectionDisplayProps
};
