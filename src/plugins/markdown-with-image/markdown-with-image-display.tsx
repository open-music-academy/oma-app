import React from 'react';
import classNames from 'classnames';
import { IMAGE_POSITION } from './constants.ts';
import Markdown from '../../components/markdown.tsx';
import ClientConfig from '../../bootstrap/client-config.ts';
import { getAccessibleUrl } from '../../utils/source-utils.ts';
import { useService } from '../../components/container-context.ts';
import CopyrightNotice from '../../components/copyright-notice.tsx';
import { contentWidthClassName } from '../../components/utility-classes.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { MarkdownWithImageContent } from './markdown-with-image-info.tsx';

// Beside the floating image, audio and video players take the width that is left, and nothing is cut off
const markdownClassName =
  'overflow-x-visible [&_:is(audio,video)]:grid [&_:is(audio,video)]:min-w-[200px] [&_:is(audio,video)]:[width:-moz-available] [&_:is(audio,video)]:[width:-webkit-fill-available]';

export default function MarkdownWithImageDisplay({ content }: SectionDisplayProps<MarkdownWithImageContent>) {
  const clientConfig = useService(ClientConfig);
  const { text, textOffsetInEm, width, image } = content;

  const imageSrc = getAccessibleUrl({ url: image.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });

  const isImageLeft = image.position === IMAGE_POSITION.left;
  const isImageRight = image.position === IMAGE_POSITION.right;
  const imageWrapperClasses = classNames(
    contentWidthClassName(image.width),
    'pt-[0.5em] pb-[1em] phone:px-0',
    { 'float-left pr-[2em] pl-0': isImageLeft },
    { 'float-right pr-0 pl-[2em]': isImageRight },
    { 'px-[2em]': !isImageLeft && !isImageRight }
  );

  return (
    <div className={`mx-auto my-0 ${contentWidthClassName(width)} flow-root phone:grid`}>
      <div className={imageWrapperClasses}>
        <img src={imageSrc} className="block w-full" />
        {!!image.copyrightNotice && (
          <CopyrightNotice value={image.copyrightNotice} markdownClassName={markdownClassName} />
        )}
      </div>
      <Markdown className={markdownClassName} style={{ paddingTop: `${textOffsetInEm}em` }} renderAnchors>
        {text}
      </Markdown>
    </div>
  );
}
