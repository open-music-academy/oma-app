import PropTypes from 'prop-types';
import classNames from 'classnames';
import MiniPager from '../../mini-pager.tsx';
import PdfDocument from '../../pdf-document.tsx';
import { useService } from '../../container-context.js';
import LazyMediaPlayer from '../../media-player/lazy-media-player.tsx';
import ClientConfig from '../../../bootstrap/client-config.ts';
import React, { useCallback, useEffect, useState } from 'react';
import { getResourceType } from '../../../utils/resource-utils.ts';
import { browserFileType } from '../../../ui/default-prop-types.js';
import { MEDIA_SCREEN_MODE, RESOURCE_TYPE } from '../../../domain/constants.ts';
import FileUnknownFilledIcon from '../../icons/files/file-unknown-filled-icon.tsx';
import { getAccessibleUrl, isInternalSourceType } from '../../../utils/source-utils.ts';
import { noop } from '../../../utils/noop.ts';

function ResourcePreview({ urlOrFile, fullWidth = false, onResourceLoad = noop }) {
  const [pdf, setPdf] = useState(null);
  const [pdfFile, setPdfFile] = useState(null);
  const clientConfig = useService(ClientConfig);
  const [sourceUrl, setSourceUrl] = useState(null);
  const [pdfPageNumber, setPdfPageNumber] = useState(1);
  const [resourceType, setResourceType] = useState(RESOURCE_TYPE.none);

  useEffect(() => {
    if (typeof urlOrFile === 'string') {
      const accessibleUrl = getAccessibleUrl({ url: urlOrFile, cdnRootUrl: clientConfig.cdnRootUrl });
      setSourceUrl(accessibleUrl);
      setResourceType(getResourceType(accessibleUrl));
      setPdfFile({
        url: accessibleUrl,
        withCredentials: isInternalSourceType({ url: accessibleUrl, cdnRootUrl: clientConfig.cdnRootUrl })
      });
      setPdfPageNumber(1);
      return () => {};
    }
    if (urlOrFile instanceof File) {
      const objectUrl = URL.createObjectURL(urlOrFile);
      setSourceUrl(objectUrl);
      setResourceType(getResourceType(urlOrFile.name));
      setPdfFile({ url: objectUrl });
      setPdfPageNumber(1);
      return () => URL.revokeObjectURL(objectUrl);
    }
    setSourceUrl(null);
    setResourceType(RESOURCE_TYPE.none);
    setPdfFile({ url: null });
    setPdfPageNumber(1);
    return () => {};
  }, [urlOrFile, clientConfig]);

  const handleImageLoad = event => {
    onResourceLoad({ resourceType, width: event.target.naturalWidth, height: event.target.naturalHeight });
  };

  const handlePdfLoad = useCallback(
    loadedPdf => {
      setPdf(loadedPdf);
      onResourceLoad({ resourceType, numPages: loadedPdf.numPages });
    },
    [onResourceLoad, resourceType]
  );

  const handleMediaLoad = durationInMilliseconds => {
    onResourceLoad({ resourceType, durationInMilliseconds });
  };

  // The placeholders are as high as the players before the file is loaded
  const renderAudio = () => {
    const classes = classNames('max-w-full items-center justify-center', fullWidth ? 'block' : 'flex');

    return (
      <div className={classes}>
        <LazyMediaPlayer
          placeholder={<div className="h-[128px]" />}
          allowDownload
          allowLoop
          allowPlaybackRate
          sourceUrl={sourceUrl}
          screenMode={MEDIA_SCREEN_MODE.none}
          onDuration={handleMediaLoad}
        />
      </div>
    );
  };

  const renderVideo = () => (
    <div className="flex max-w-full items-center justify-center">
      <LazyMediaPlayer
        placeholder={<div className="h-[270px]" />}
        allowDownload
        allowLoop
        allowPlaybackRate
        sourceUrl={sourceUrl}
        onDuration={handleMediaLoad}
      />
    </div>
  );

  const renderImage = () => (
    <div className="ResourcePreview-image flex justify-center">
      <img className="max-h-full max-w-full object-contain" src={sourceUrl} onLoad={handleImageLoad} />
    </div>
  );

  const renderPdf = () => (
    <div className="flex flex-col">
      <PdfDocument file={pdfFile} pageNumber={pdfPageNumber} onLoadSuccess={handlePdfLoad} />
      <MiniPager currentPage={pdfPageNumber} totalPages={pdf?.numPages || 0} onNavigate={setPdfPageNumber} />
    </div>
  );

  const renderGenericFile = () => (
    <div className="block text-[length:12em]">
      <FileUnknownFilledIcon />
    </div>
  );

  const getHeightClass = () => {
    if (fullWidth || resourceType === RESOURCE_TYPE.video) {
      return 'h-auto';
    }
    return resourceType === RESOURCE_TYPE.pdf ? 'h-full' : 'h-[280px]';
  };

  const classes = classNames(
    'ResourcePreview min-w-[180px] justify-center overflow-hidden bg-transparent',
    getHeightClass(),
    fullWidth ? 'block w-full [max-width:unset]' : 'flex max-w-[360px]'
  );

  return (
    <div className={classes}>
      {resourceType === RESOURCE_TYPE.audio && renderAudio()}
      {resourceType === RESOURCE_TYPE.video && renderVideo()}
      {resourceType === RESOURCE_TYPE.image && renderImage()}
      {resourceType === RESOURCE_TYPE.pdf && renderPdf()}
      {resourceType === RESOURCE_TYPE.unknown && renderGenericFile()}
    </div>
  );
}

ResourcePreview.propTypes = {
  urlOrFile: PropTypes.oneOfType([PropTypes.string, browserFileType]).isRequired,
  fullWidth: PropTypes.bool,
  onResourceLoad: PropTypes.func
};

export default ResourcePreview;
