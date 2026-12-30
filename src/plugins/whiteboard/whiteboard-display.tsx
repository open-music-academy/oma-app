import React, { useCallback } from 'react';
import Markdown from '../../components/markdown.tsx';
import { WhiteboardCanvas } from './whiteboard-canvas.tsx';
import type { CanvasData } from './whiteboard-canvas.tsx';
import ClientConfig from '../../bootstrap/client-config.js';
import { getAccessibleUrl } from '../../utils/source-utils.ts';
import { useService } from '../../components/container-context.js';
import CopyrightNotice from '../../components/copyright-notice.tsx';
import { getHeightForAspectRatio } from '../../utils/aspect-ratio-utils.js';
import { contentWidthClassName } from '../../components/utility-classes.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { WhiteboardContent } from './whiteboard-info.tsx';

export type WhiteboardInputData = { canvasData: CanvasData | null };

const createInitialData = (): WhiteboardInputData => ({ canvasData: null });

export default function WhiteboardDisplay({
  content,
  input,
  canModifyInput,
  onInputChanged
}: SectionDisplayProps<WhiteboardContent, WhiteboardInputData>) {
  const data = input.data || createInitialData();
  const { label, width, viewportWidth, aspectRatio, image, isBorderVisible } = content;

  const clientConfig = useService(ClientConfig) as { cdnRootUrl: string };
  const backgroundImageUrl = image.sourceUrl
    ? getAccessibleUrl({ url: image.sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl })
    : null;

  const handleCanvasDataChange = useCallback(
    (newCanvasData: CanvasData) => {
      onInputChanged({ canvasData: newCanvasData });
    },
    [onInputChanged]
  );

  const viewportHeight = getHeightForAspectRatio(viewportWidth, aspectRatio);

  return (
    <div className={`mx-auto my-0 ${contentWidthClassName(width)}`}>
      {!!label && (
        <div className="pb-2.5">
          <Markdown inline>{label}</Markdown>
        </div>
      )}
      <WhiteboardCanvas
        data={data.canvasData}
        disabled={!canModifyInput}
        viewportWidth={viewportWidth}
        viewportHeight={viewportHeight}
        isBorderVisible={isBorderVisible}
        backgroundImageUrl={backgroundImageUrl}
        onChange={handleCanvasDataChange}
      />
      {!!image.copyrightNotice && <CopyrightNotice value={image.copyrightNotice} />}
    </div>
  );
}
