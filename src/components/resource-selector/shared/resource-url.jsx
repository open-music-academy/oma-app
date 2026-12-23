import React from 'react';
import PropTypes from 'prop-types';
import { toast } from 'sonner';
import { Tooltip } from '../../tooltip.tsx';
import Logger from '../../../common/logger.js';
import { useTranslation } from 'react-i18next';
import { IconLink } from '../../icons/icons.tsx';
import LiteralUrlLink from '../../literal-url-link.jsx';
import { useService } from '../../container-context.js';
import { handleError } from '../../../ui/error-helper.js';
import ClientConfig from '../../../bootstrap/client-config.js';
import { getAccessibleUrl } from '../../../utils/source-utils.js';

const logger = new Logger(import.meta.url);

function ResourceUrl({ url }) {
  const { t } = useTranslation();
  const clientConfig = useService(ClientConfig);
  const accessibleUrl = getAccessibleUrl({ url, cdnRootUrl: clientConfig.cdnRootUrl });

  const handleCopyUrlToClipboardClick = async event => {
    event.preventDefault();
    event.stopPropagation();
    try {
      await window.navigator.clipboard.writeText(accessibleUrl);
      toast.success(t('common:urlCopiedToClipboard'));
    } catch (error) {
      handleError({ message: t('common:copyUrlToClipboardError'), error, logger, t, duration: 30 });
    }
  };

  return (
    <div className="ResourceUrl mt-[30px] grid grid-flow-col place-content-center items-baseline gap-control-wide text-(length:--oma-font-size-sm) text-foreground-secondary">
      <Tooltip title={t('common:copyUrlToClipboard')}>
        <a onClick={handleCopyUrlToClipboardClick}>
          <div className="text-(length:--oma-font-size) text-[#494949]">
            <IconLink aria-label="Copy URL" />
          </div>
        </a>
      </Tooltip>
      <LiteralUrlLink href={accessibleUrl} targetBlank />
    </div>
  );
}

ResourceUrl.propTypes = {
  url: PropTypes.string.isRequired
};

export default ResourceUrl;
