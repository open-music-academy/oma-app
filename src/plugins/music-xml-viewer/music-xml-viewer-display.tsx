import React from 'react';
import Markdown from '../../components/markdown.tsx';
import ClientConfig from '../../bootstrap/client-config.js';
import { getAccessibleUrl } from '../../utils/source-utils.ts';
import { useService } from '../../components/container-context.js';
import MusicXmlDocument from '../../components/music-xml-document.tsx';
import { contentWidthClassName } from '../../components/utility-classes.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { MusicXmlViewerContent } from './music-xml-viewer-info.tsx';

function MusicXmlViewerDisplay({ content }: SectionDisplayProps<MusicXmlViewerContent>) {
  const clientConfig = useService(ClientConfig);

  const { sourceUrl, zoom, width, caption } = content;
  const actualUrl = sourceUrl ? getAccessibleUrl({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl }) : null;

  return (
    <div>
      <div className={`mx-auto my-0 ${contentWidthClassName(width || 100)}`}>
        <MusicXmlDocument url={actualUrl} zoom={zoom} />
      </div>
      {!!caption && (
        <div className={`mx-auto my-0 text-center ${contentWidthClassName(width || 100)}`}>
          <Markdown inline>{caption}</Markdown>
        </div>
      )}
    </div>
  );
}

export default MusicXmlViewerDisplay;
