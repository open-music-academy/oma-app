import type { SettingsHomepageTrustLogo } from '../../ui/client-types.ts';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { cssUrl } from '../../utils/css-utils.ts';
import { useService } from '../container-context.ts';
import { useSettings } from '../settings-context.ts';
import ClientConfig from '../../bootstrap/client-config.ts';
import { getAccessibleUrl } from '../../utils/source-utils.ts';

function HomepageTrustFooter() {
  const settings = useSettings();
  const clientConfig = useService(ClientConfig);
  const { t } = useTranslation('homepageTrustFooter');

  const homepageTrustLogos = settings.homepageTrustLogos;

  if (!homepageTrustLogos || !homepageTrustLogos.length) {
    return null;
  }

  const renderTrustLogo = (item: SettingsHomepageTrustLogo, index: number) => {
    const logoUrl = getAccessibleUrl({ url: item.logoUrl, cdnRootUrl: clientConfig.cdnRootUrl });

    return (
      <a
        key={index}
        className="mx-[15px] my-0 h-[60px] w-[150px]"
        href={item.institutionUrl}
        target="_blank"
        rel="noreferrer"
      >
        <div className="size-full bg-contain bg-center bg-no-repeat" style={{ backgroundImage: cssUrl(logoUrl) }} />
      </a>
    );
  };

  return (
    <div className="HomepageTrustFooter grid w-full grid-flow-row place-items-center gap-[15px] bg-background-trust-footer px-0 py-page phone:p-[calc(var(--oma-page-padding)/2)]">
      {t('supportedBy')}
      <div className="flex flex-wrap items-center justify-center">{homepageTrustLogos.map(renderTrustLogo)}</div>
    </div>
  );
}

export default HomepageTrustFooter;
