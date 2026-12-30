import React from 'react';
import { Progress } from './progress.tsx';
import prettyBytes from 'pretty-bytes';
import { useLocale } from './locale-context.tsx';
import { useTranslation } from 'react-i18next';

type UsedStorageProps = {
  maxBytes?: number;
  showLabel?: boolean;
  usedBytes?: number;
};

function UsedStorage({ usedBytes = 0, maxBytes = 0, showLabel = false }: UsedStorageProps) {
  const { t } = useTranslation('usedStorage');
  const { uiLocale } = useLocale();

  const percent = maxBytes ? (usedBytes * 100) / maxBytes : 101;
  const displayedPercent = percent > 100 ? t('storageSpaceExceeded') : `${Math.round(percent)} %`;
  const status = percent >= 95 ? 'exception' : 'normal';

  const maxSpace = prettyBytes(maxBytes, { locale: uiLocale });
  const usedSpace = prettyBytes(usedBytes, { locale: uiLocale });

  return (
    <div className="UsedStorage w-full">
      <div className="UsedStorage-progress flex items-baseline">
        {!!showLabel && <span className="mr-[15px] flex-none">{t('label')}:</span>}
        <Progress
          className="mb-0"
          strokeLinecap="square"
          percent={Math.min(100, percent)}
          status={status}
          showInfo={false}
        />
        <span className="shrink-0 pl-2.5">{displayedPercent}</span>
      </div>
      <span className="flex justify-end text-(length:--oma-font-size-xs)">{`${usedSpace} / ${maxSpace}`}</span>
    </div>
  );
}

export default UsedStorage;
