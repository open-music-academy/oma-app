import PropTypes from 'prop-types';
import Logger from '../common/logger.js';
import StarRating from './star-rating.tsx';
import { useUser } from './user-context.jsx';
import DeleteButton from './delete-button.tsx';
import { useTranslation } from 'react-i18next';
import DocumentRating from './document-rating.tsx';
import { Progress } from './progress.tsx';
import { Modal } from './modal.tsx';
import { Spin } from './spin.tsx';
import { Divider } from './divider.tsx';
import { handleApiError } from '../ui/error-helper.js';
import { useSessionAwareApiClient } from '../ui/api-helper.js';
import { documentRatingShape } from '../ui/default-prop-types.js';
import React, { Fragment, useCallback, useEffect, useState } from 'react';
import DocumentRatingApiClient from '../api-clients/document-rating-api-client.js';
import { modalBodyClassName, modalClassName } from './utility-classes.ts';

const logger = new Logger(import.meta.url);

const STAR_STROKE_COLOR = 'rgb(250, 219, 20)';

function RatingDialog({ documentRating, isOpen, onDocumentRatingChange, onClose }) {
  const user = useUser();
  const { t } = useTranslation('ratingDialog');
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [userRatingValue, setUserRatingValue] = useState(null);
  const documentRatingApiClient = useSessionAwareApiClient(DocumentRatingApiClient);

  const { documentId } = documentRating;

  const loadRating = useCallback(async () => {
    try {
      setIsLoading(true);
      const rating = await documentRatingApiClient.getRating({ documentId });
      setUserRatingValue(rating?.value || null);
      setIsLoading(false);
    } catch (error) {
      handleApiError({ error, t, logger });
    }
  }, [documentId, documentRatingApiClient, t]);

  useEffect(() => {
    if (isOpen && user) {
      loadRating();
    }
  }, [isOpen, user, loadRating]);

  const handleUserRatingValueChange = async val => {
    try {
      setIsSaving(true);
      setUserRatingValue(val);
      const response = await documentRatingApiClient.saveRating({ documentId, value: val });
      setIsSaving(false);
      onDocumentRatingChange(response.documentRating);
    } catch (error) {
      handleApiError({ error, t, logger });
    }
  };

  const handleClearButtonClick = async () => {
    try {
      setIsSaving(true);
      setUserRatingValue(null);
      const response = await documentRatingApiClient.deleteRating({ documentId });
      setIsSaving(false);
      onDocumentRatingChange(response.documentRating);
    } catch (error) {
      handleApiError({ error, t, logger });
    }
  };

  return (
    <Modal open={isOpen} footer={null} destroyOnClose title={t('title')} className={modalClassName} onCancel={onClose}>
      <div className={modalBodyClassName}>
        <Spin spinning={isLoading || isSaving}>
          <div className="mb-2 font-bold">{t('totalRatingHeader')}</div>
          <div className="mb-5">
            <DocumentRating
              oneLine
              value={documentRating.averageRatingValue}
              totalCount={documentRating.ratingsCount}
            />
          </div>
          <div className="grid grid-flow-row grid-cols-[auto_1fr_auto] grid-rows-[repeat(5,auto)] gap-x-2.5 gap-y-0 text-(length:--oma-font-size-sm)">
            {documentRating.ratingsCountPerValue.map((value, index) => (
              <Fragment key={index}>
                <div>{t('stars', { starCount: index + 1 })}</div>
                <div>
                  <Progress
                    size="small"
                    showInfo={false}
                    strokeColor={STAR_STROKE_COLOR}
                    percent={documentRating.ratingsCount ? (value / documentRating.ratingsCount) * 100 : 0}
                  />
                </div>
                <div>{value}</div>
              </Fragment>
            ))}
          </div>
          {!!user && (
            <Fragment>
              <Divider />
              <div className="mb-2 font-bold">{t('userRatingHeader')}</div>
              <div className="mb-[25px]">{t('userRatingExplanation')}</div>
              <div className="RatingDialog-userRating grid grid-flow-col grid-cols-[repeat(3,auto)] grid-rows-[auto] [align-items:end] gap-2.5 [justify-content:start]">
                <div>
                  <StarRating value={userRatingValue} onChange={handleUserRatingValueChange} />
                </div>
                <div className="text-(length:--oma-font-size-sm)">
                  ({userRatingValue ? t('stars', { starCount: userRatingValue }) : t('noUserRating')})
                </div>
                <div>
                  <DeleteButton onClick={handleClearButtonClick} disabled={userRatingValue === null} />
                </div>
              </div>
            </Fragment>
          )}
        </Spin>
      </div>
    </Modal>
  );
}

RatingDialog.propTypes = {
  documentRating: documentRatingShape.isRequired,
  isOpen: PropTypes.bool.isRequired,
  onDocumentRatingChange: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired
};

export default RatingDialog;
