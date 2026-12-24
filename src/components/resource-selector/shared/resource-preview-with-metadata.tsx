import prettyBytes from 'pretty-bytes';
import React, { useState } from 'react';
import type { ComponentType } from 'react';
import ResourceUrl from './resource-url.jsx';
import { useTranslation } from 'react-i18next';
import urlUtils from '../../../utils/url-utils.js';
import JsResourcePreview from './resource-preview.jsx';
import mimeTypeHelper from '../../../ui/mime-type-helper.js';
import { RESOURCE_TYPE } from '../../../domain/constants.js';
import { usePercentageFormat } from '../../locale-context.jsx';
import { formatMediaPosition } from '../../../utils/media-utils.js';
import { resourceSelectorContentRowsClassName, resourceSelectorFileNameClassName } from '../../utility-classes.ts';

// A file picked for upload, with the object URL the upload screens give it
export type UploadFile = File & { url?: string };

type ResourceData = {
  resourceType: string;
  width?: number;
  height?: number;
  durationInMilliseconds?: number;
};

// A JavaScript module whose inferred prop types are too narrow
const ResourcePreview = JsResourcePreview as unknown as ComponentType<{
  urlOrFile: string | UploadFile;
  onResourceLoad: (resourceData: ResourceData) => void;
}>;

type ResourcePreviewWithMetadataProps = {
  urlOrFile: string | UploadFile;
  size?: number | null;
  showName?: boolean;
  showUrl?: boolean;
};

function ResourcePreviewWithMetadata({
  urlOrFile,
  size = null,
  showName = false,
  showUrl = false
}: ResourcePreviewWithMetadataProps) {
  const { t } = useTranslation();
  const formatPercentage = usePercentageFormat();
  const [resourceData, setResourceData] = useState<ResourceData>({ resourceType: RESOURCE_TYPE.none });

  const fileName = urlOrFile instanceof File ? urlOrFile.name : decodeURIComponent(urlUtils.getFileName(urlOrFile));
  const fileUrl = urlOrFile instanceof File ? urlOrFile.url : urlOrFile;
  const category = mimeTypeHelper.getCategory(fileName);

  return (
    <div className={resourceSelectorContentRowsClassName}>
      {!!showName && <div className={resourceSelectorFileNameClassName}>{fileName}</div>}

      <div className="mx-auto my-0 grid w-fit grid-flow-row items-center justify-center gap-control-wide rounded-md border border-border-light bg-white p-content">
        <ResourcePreview urlOrFile={urlOrFile} onResourceLoad={setResourceData} />
        <div className="flex flex-wrap justify-between pt-[5px] text-(length:--oma-font-size-sm) text-foreground-secondary">
          <div>{mimeTypeHelper.localizeCategory(category, t)}</div>
          {typeof size === 'number' && <div>{prettyBytes(size)}</div>}
          {resourceData.resourceType === RESOURCE_TYPE.image && (
            <div>
              {resourceData.width}&nbsp;x&nbsp;{resourceData.height}&nbsp;px
            </div>
          )}
          {(resourceData.resourceType === RESOURCE_TYPE.audio || resourceData.resourceType === RESOURCE_TYPE.video) && (
            <div>
              {formatMediaPosition({ position: 1, duration: resourceData.durationInMilliseconds, formatPercentage })}
            </div>
          )}
        </div>
      </div>

      {!!showUrl && <ResourceUrl url={fileUrl} />}
    </div>
  );
}

export default ResourcePreviewWithMetadata;
