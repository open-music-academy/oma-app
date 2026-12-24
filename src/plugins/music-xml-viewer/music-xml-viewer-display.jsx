import React from 'react';
import Markdown from '../../components/markdown.tsx';
import ClientConfig from '../../bootstrap/client-config.js';
import { getAccessibleUrl } from '../../utils/source-utils.js';
import { useService } from '../../components/container-context.js';
import { sectionDisplayProps } from '../../ui/default-prop-types.js';
import MusicXmlDocument from '../../components/music-xml-document.jsx';
import { contentWidthClassName } from '../../components/utility-classes.ts';

function MusicXmlViewerDisplay({ content }) {
  const clientConfig = useService(ClientConfig);

  const { sourceUrl, zoom, width, caption } = content;
  const actualUrl = sourceUrl ? getAccessibleUrl({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl }) : null;

  return (
    <div className="MusicXmlViewerDisplay">
      <div className={`MusicXmlViewerDisplay-viewer mx-auto my-0 ${contentWidthClassName(width || 100)}`}>
        <MusicXmlDocument url={actualUrl} zoom={zoom} />
      </div>
      {!!caption && (
        <div
          className={`MusicXmlViewerDisplay-caption mx-auto my-0 text-center ${contentWidthClassName(width || 100)}`}
        >
          <Markdown inline>{caption}</Markdown>
        </div>
      )}
    </div>
  );
}

MusicXmlViewerDisplay.propTypes = {
  ...sectionDisplayProps
};

export default MusicXmlViewerDisplay;
