import { Spin } from './spin.tsx';
import Logger from '../common/logger.ts';
import { useIsMounted } from '../ui/hooks.ts';
import { useTranslation } from 'react-i18next';
import MarkdownInput from './markdown-input.tsx';
import { useService } from './container-context.js';
import { SOURCE_TYPE } from '../domain/constants.ts';
import { handleApiError } from '../ui/error-helper.ts';
import ClientConfig from '../bootstrap/client-config.ts';
import React, { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import LicenseManager from '../resources/license-manager.ts';
import { useSessionAwareApiClient } from '../ui/api-helper.ts';
import { getWikimediaPageFromUrl } from '../utils/wikimedia-utils.ts';
import { getPortableUrl, getSourceType } from '../utils/source-utils.ts';
import type { SourceType } from '../utils/source-utils.ts';
import MediaLibraryApiClient from '../api-clients/media-library-api-client.ts';

const logger = new Logger(import.meta.url);

type License = { key: string; url: string };

type LicenseService = { getLicenseByKey: (key: string) => License | undefined };

type MediaLibraryItem = { shortDescription: string; licenses: string[] };

type SourceChange = { canonicalUrl: string; sourceType: SourceType; mediaLibraryItem: MediaLibraryItem | null };

type CopyrightNoticeEditorProps = {
  value?: string;
  // When it changes, a notice for the new source replaces the value
  sourceUrl?: string;
  debounced?: boolean;
  onChange: (value: string) => void;
};

// An input for the copyright notice of a media source, filled in when the source changes: with the link for YouTube
// and Wikimedia Commons, with the description and the licenses for the media library
function CopyrightNoticeEditor({
  value = '',
  sourceUrl = '',
  debounced = false,
  onChange
}: CopyrightNoticeEditorProps) {
  const isMountedRef = useIsMounted();
  const clientConfig = useService(ClientConfig) as { cdnRootUrl: string };
  const initialSourceUrlRef = useRef(sourceUrl);
  const licenseManager = useService(LicenseManager) as LicenseService;
  const [isLoading, setIsLoading] = useState(false);
  const currentLoadingCanonicalUrlRef = useRef<string | null>(null);
  const { t } = useTranslation('copyrightNoticeEditor');
  const mediaLibraryApiClient = useSessionAwareApiClient(MediaLibraryApiClient);

  const handleSourceChange = ({ canonicalUrl, sourceType, mediaLibraryItem }: SourceChange) => {
    let newValue;
    if (canonicalUrl && sourceType === SOURCE_TYPE.youtube) {
      newValue = t('youtubeCopyrightNotice', { link: canonicalUrl });
    } else if (canonicalUrl && sourceType === SOURCE_TYPE.wikimedia) {
      newValue = t('wikimediaCopyrightNotice', { link: getWikimediaPageFromUrl(canonicalUrl) });
    } else if (canonicalUrl && sourceType === SOURCE_TYPE.mediaLibrary && mediaLibraryItem) {
      const licenseLabel = mediaLibraryItem.licenses.length > 1 ? t('common:licenses') : t('common:license');
      const licensesValue = mediaLibraryItem.licenses
        .map(licenseKey => {
          const foundLicense = licenseManager.getLicenseByKey(licenseKey);
          return foundLicense ? `[${licenseKey}](${encodeURI(foundLicense.url)})` : licenseKey;
        })
        .join(', ');
      newValue = mediaLibraryItem.shortDescription
        ? `${mediaLibraryItem.shortDescription}\n\n${licenseLabel}: ${licensesValue}`
        : `${licenseLabel}: ${licensesValue}`;
    } else {
      newValue = '';
    }

    onChange(newValue);
  };

  const handleLoadingError = (error: unknown) => {
    handleApiError({ error, logger, t });
  };

  // The effect below runs only when the source changes, but calls the current handlers
  const handleChangeRef = useRef(handleSourceChange);
  const handleApiErrorRef = useRef(handleLoadingError);
  handleChangeRef.current = handleSourceChange;
  handleApiErrorRef.current = handleLoadingError;

  useEffect(() => {
    if (sourceUrl === initialSourceUrlRef.current) {
      return;
    }

    const sourceType = getSourceType({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });
    const canonicalUrl = getPortableUrl({ url: sourceUrl, cdnRootUrl: clientConfig.cdnRootUrl });

    handleChangeRef.current({ canonicalUrl, sourceType, mediaLibraryItem: null });

    if (sourceType === SOURCE_TYPE.mediaLibrary) {
      currentLoadingCanonicalUrlRef.current = canonicalUrl;
      setIsLoading(true);
      (async () => {
        let error;
        let mediaLibraryItem;
        try {
          error = null;
          mediaLibraryItem = await mediaLibraryApiClient.findMediaLibraryItem({ url: canonicalUrl });
        } catch (err) {
          error = err;
          mediaLibraryItem = null;
        }

        if (!isMountedRef.current) {
          return;
        }

        if (currentLoadingCanonicalUrlRef.current === canonicalUrl) {
          setIsLoading(false);
          currentLoadingCanonicalUrlRef.current = null;

          if (mediaLibraryItem) {
            handleChangeRef.current({ canonicalUrl, sourceType, mediaLibraryItem });
          }

          if (error) {
            handleApiErrorRef.current(error);
          }
        }
      })();
    } else {
      currentLoadingCanonicalUrlRef.current = null;
      setIsLoading(false);
    }
  }, [sourceUrl, clientConfig.cdnRootUrl, mediaLibraryApiClient, isMountedRef]);

  const handleValueChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    onChange(event.target.value);
  };

  return (
    <Spin spinning={isLoading}>
      <MarkdownInput value={value} debounced={debounced} onChange={handleValueChange} />
    </Spin>
  );
}

export default CopyrightNoticeEditor;
