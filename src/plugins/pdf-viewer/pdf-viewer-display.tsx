import { useTranslation } from 'react-i18next';
import urlUtils from '../../utils/url-utils.ts';
import Markdown from '../../components/markdown.tsx';
import MiniPager from '../../components/mini-pager.tsx';
import PdfDocument from '../../components/pdf-document.tsx';
import ClientConfig from '../../bootstrap/client-config.js';
import React, { useEffect, useMemo, useState } from 'react';
import { useService } from '../../components/container-context.js';
import { useIsMounted, useOnComponentUnmount } from '../../ui/hooks.js';
import { getAccessibleUrl, isInternalSourceType } from '../../utils/source-utils.ts';
import { contentWidthClassName } from '../../components/utility-classes.ts';
import type { SectionDisplayProps } from '../plugin-types.ts';
import type { PdfViewerContent } from './pdf-viewer-info.tsx';
import type { LoadedPdf } from '../../components/pdf-document.tsx';

function PdfViewerDisplay({ content }: SectionDisplayProps<PdfViewerContent>) {
  const { sourceUrl, initialPageNumber, showTextOverlay, width, caption } = content;

  const isMounted = useIsMounted();
  const [pdf, setPdf] = useState<LoadedPdf | null>(null);
  const { t } = useTranslation('pdfViewer');
  const clientConfig = useService(ClientConfig) as { cdnRootUrl: string };
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [pageNumber, setPageNumber] = useState(initialPageNumber);

  const [fileObject, fileName] = useMemo(() => {
    if (!sourceUrl) {
      return [null, null];
    }

    const url = getAccessibleUrl({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });
    const withCredentials = isInternalSourceType({ url, cdnRootUrl: clientConfig.cdnRootUrl });
    const newFileName = urlUtils.getFileName(url);
    return [{ url, withCredentials }, newFileName];
  }, [sourceUrl, clientConfig.cdnRootUrl]);

  const handleDocumentLoadSuccess = (loadedPdfDocument: LoadedPdf) => {
    setPdf(loadedPdfDocument);
    setPageNumber(initialPageNumber);
  };

  useEffect(() => {
    (async () => {
      if (!pdf) {
        setDownloadUrl(null);
      } else {
        const data = await pdf.getData();
        if (isMounted.current) {
          setDownloadUrl(oldDownloadUrl => {
            if (oldDownloadUrl) {
              setTimeout(() => URL.revokeObjectURL(oldDownloadUrl), 0);
            }

            return URL.createObjectURL(new Blob([data as BlobPart]));
          });
        }
      }
    })();
  }, [pdf, isMounted]);

  useOnComponentUnmount(() => {
    if (downloadUrl) {
      URL.revokeObjectURL(downloadUrl);
    }
  });

  return (
    <div>
      <div className={`mx-auto my-0 ${contentWidthClassName(width || 100)}`}>
        <PdfDocument
          file={fileObject}
          pageNumber={pageNumber}
          showTextOverlay={showTextOverlay}
          onLoadSuccess={handleDocumentLoadSuccess}
        />
      </div>
      {!!caption && (
        <div className={`mx-auto my-0 text-center ${contentWidthClassName(width || 100)}`}>
          <Markdown inline>{caption}</Markdown>
        </div>
      )}
      <MiniPager currentPage={pageNumber} totalPages={pdf?.numPages || 0} onNavigate={setPageNumber} />
      {!!downloadUrl && !!fileName && (
        <a
          className="mx-auto my-0 block text-center text-(length:--oma-font-size-xs)"
          download={fileName}
          href={downloadUrl}
        >
          {t('downloadLinkText')}
        </a>
      )}
    </div>
  );
}

export default PdfViewerDisplay;
