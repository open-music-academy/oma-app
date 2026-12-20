import React from 'react';
import { Progress } from './progress.tsx';
import PropTypes from 'prop-types';
import prettyBytes from 'pretty-bytes';
import { useLocale } from './locale-context.jsx';
import { useTranslation } from 'react-i18next';

function UsedStorage({ usedBytes = 0, maxBytes = 0, showLabel = false }) {
  const { t } = useTranslation('usedStorage');
  const { uiLocale } = useLocale();

  const percent = maxBytes ? (usedBytes * 100) / maxBytes : 101;
  const displayedPercent = percent > 100 ? t('storageSpaceExceeded') : `${Math.round(percent)} %`;
  const status = percent >= 95 ? 'exception' : 'normal';

  const maxSpace = prettyBytes(maxBytes, { locale: uiLocale });
  const usedSpace = prettyBytes(usedBytes, { locale: uiLocale });

  return (
    <div className="UsedStorage">
      <div className="UsedStorage-progress">
        {!!showLabel && <span className="UsedStorage-progressLabel">{t('label')}:</span>}
        <Progress strokeLinecap="square" percent={Math.min(100, percent)} status={status} showInfo={false} />
        <span className="UserStorage-progressPercentage">{displayedPercent}</span>
      </div>
      <span className="UsedStorage-occupiedSpace">{`${usedSpace} / ${maxSpace}`}</span>
    </div>
  );
}

UsedStorage.propTypes = {
  maxBytes: PropTypes.number,
  showLabel: PropTypes.bool,
  usedBytes: PropTypes.number
};

export default UsedStorage;
