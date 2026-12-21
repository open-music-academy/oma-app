import { Spin } from '../spin.tsx';
import { Button } from '../ui/button.tsx';
import routes from '../../utils/routes.js';
import Logger from '../../common/logger.js';
import { useTranslation } from 'react-i18next';
import React, { useEffect, useState } from 'react';
import { useDateFormat } from '../locale-context.jsx';
import { BATCH_TYPE } from '../../domain/constants.js';
import { handleApiError } from '../../ui/error-helper.js';
import WarningIcon from '../icons/general/warning-icon.jsx';
import { useSessionAwareApiClient } from '../../ui/api-helper.js';
import BatchApiClient from '../../api-clients/batch-api-client.js';

const logger = new Logger(import.meta.url);

function TechnicalMaintenanceTab() {
  const { formatDate } = useDateFormat();
  const [isLoading, setIsLoading] = useState(false);
  const [latestBatches, setLatestBatches] = useState({});
  const { t } = useTranslation('technicalMaintenanceTab');
  const batchApiClient = useSessionAwareApiClient(BatchApiClient);

  useEffect(() => {
    (async () => {
      try {
        setIsLoading(true);
        const res = await batchApiClient.getLatestBatches();
        setLatestBatches(res.batches);
      } catch (error) {
        handleApiError({ error, logger, t });
      } finally {
        setIsLoading(false);
      }
    })();
  }, [batchApiClient, t]);

  const handleStartBatchClick = async batchType => {
    try {
      const batch = await batchApiClient.postBatchRequest(batchType);
      window.location = routes.getBatchUrl(batch._id);
    } catch (error) {
      handleApiError({ t, logger, error });
    }
  };

  return (
    <div className="TechnicalMaintenanceTab">
      <Spin size="large" spinning={isLoading} delay={500}>
        {Object.values(BATCH_TYPE).map(batchType => (
          <section key={batchType} className="not-last:mb-[75px]">
            <div className="mb-[5px] font-bold">{t(`batchSectionHeader_${batchType}`)}</div>
            <div className="mb-[25px] text-(length:--oma-font-size-sm)">
              <span className="pr-2 text-(length:--oma-font-size) text-warning-dark">
                <WarningIcon />
              </span>
              {t(`batchSectionInfo_${batchType}`)}
            </div>
            <div className="pb-[15px]">{t(`batchSectionDescription_${batchType}`)}</div>
            <div className="flex flex-col [align-items:end]">
              <Button onClick={() => handleStartBatchClick(batchType)}>{t('start')}</Button>
              {!!latestBatches[batchType] && (
                <div className="mt-[5px] text-(length:--oma-font-size-sm)">
                  {t('lastExecution')}:&nbsp;
                  <a href={routes.getBatchUrl(latestBatches[batchType]._id)}>
                    {formatDate(latestBatches[batchType].createdOn)}
                  </a>
                </div>
              )}
            </div>
          </section>
        ))}
      </Spin>
    </div>
  );
}

export default TechnicalMaintenanceTab;
