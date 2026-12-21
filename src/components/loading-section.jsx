import React from 'react';
import { Spin } from './spin.tsx';
import { useTranslation } from 'react-i18next';

function LoadingSection() {
  const { t } = useTranslation('loadingSection');

  return (
    <div className="LoadingSection grid items-center justify-items-center p-content">
      <Spin tip={t('messageTitle')} size="large">
        &nbsp;
      </Spin>
    </div>
  );
}

export default LoadingSection;
