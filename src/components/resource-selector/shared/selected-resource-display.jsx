import React from 'react';
import PropTypes from 'prop-types';
import { toast } from 'sonner';
import { Tooltip } from '../../tooltip.tsx';
import { useTranslation } from 'react-i18next';
import Logger from '../../../common/logger.js';
import { IconLink } from '../../icons/icons.tsx';
import ResourcePreview from './resource-preview.jsx';
import BreakIntoWords from '../../break-into-words.tsx';
import { useService } from '../../container-context.js';
import { handleError } from '../../../ui/error-helper.js';
import ClientConfig from '../../../bootstrap/client-config.js';
import { getAccessibleUrl } from '../../../utils/source-utils.js';
import { browserFileType } from '../../../ui/default-prop-types.js';

const logger = new Logger(import.meta.url);

function SelectedResourceDisplay({ urlOrFile, actions = null, footer = null }) {
  const clientConfig = useService(ClientConfig);
  const { t } = useTranslation('selectedResourceDisplay');

  const isUrl = typeof urlOrFile === 'string';
  const isFile = urlOrFile instanceof File;

  let subtitle;
  if (isUrl) {
    subtitle = urlOrFile;
  } else if (isFile) {
    subtitle = urlOrFile.name;
  } else {
    subtitle = null;
  }

  const handleCopyToClipboardClick = async () => {
    const accessibleUrl = getAccessibleUrl({ url: urlOrFile, cdnRootUrl: clientConfig.cdnRootUrl });

    try {
      await window.navigator.clipboard.writeText(accessibleUrl);
      toast.success(t('common:urlCopiedToClipboard'));
    } catch (error) {
      handleError({ message: t('common:copyUrlToClipboardError'), error, logger, t, duration: 30 });
    }
  };

  return (
    <div className="SelectedResourceDisplay flex flex-col items-center justify-center gap-2 text-center">
      <div>
        <div className="font-bold">{t('currentlySelectedFile')}:</div>
        {!!subtitle && (
          <div className="grid grid-flow-col gap-[5px] text-start">
            {!!isUrl && (
              <Tooltip title={t('common:copyUrlToClipboard')}>
                <IconLink aria-label="Copy URL" onClick={handleCopyToClipboardClick} />
              </Tooltip>
            )}
            <div className="text-(length:--oma-font-size-sm)">
              <BreakIntoWords>{subtitle}</BreakIntoWords>
            </div>
          </div>
        )}
      </div>
      <ResourcePreview urlOrFile={urlOrFile} />
      {!!actions && <div className="grid grid-flow-col place-items-center gap-2.5">{actions}</div>}
      {!!footer && <div className="mt-2.5 text-(length:--oma-font-size-sm)">{footer}</div>}
    </div>
  );
}

SelectedResourceDisplay.propTypes = {
  urlOrFile: PropTypes.oneOfType([PropTypes.string, browserFileType]).isRequired,
  actions: PropTypes.node,
  footer: PropTypes.node
};

export default SelectedResourceDisplay;
