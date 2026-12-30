import type { MouseEvent } from 'react';
import React from 'react';
import { toast } from 'sonner';
import { Tooltip } from '../../tooltip.tsx';
import Logger from '../../../common/logger.ts';
import { useTranslation } from 'react-i18next';
import { IconLink } from '../../icons/icons.tsx';
import LiteralUrlLink from '../../literal-url-link.tsx';
import { useService } from '../../container-context.ts';
import { handleError } from '../../../ui/error-helper.ts';
import ClientConfig from '../../../bootstrap/client-config.ts';
import { getAccessibleUrl } from '../../../utils/source-utils.ts';

const logger = new Logger(import.meta.url);

type ResourceUrlProps = {
  url?: string;
};

function ResourceUrl({ url }: ResourceUrlProps) {
  const { t } = useTranslation();
  const clientConfig = useService(ClientConfig);
  const accessibleUrl = getAccessibleUrl({ url, cdnRootUrl: clientConfig.cdnRootUrl });

  const handleCopyUrlToClipboardClick = async (event: MouseEvent) => {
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

export default ResourceUrl;
