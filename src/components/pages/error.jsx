import React from 'react';
import { Button } from '../ui/button.tsx';
import PropTypes from 'prop-types';
import routes from '../../utils/routes.js';
import { useTranslation } from 'react-i18next';
import PageTemplate from '../page-template.jsx';
import { HTTP_STATUS } from '../../domain/constants.js';
import EmptyState, { EMPTY_STATE_STATUS } from '../empty-state.jsx';
import { ArrowLeftIcon, AlertCircleFilledIcon, FileSearchIcon, HouseIcon, BanIcon } from '../icons/icons.tsx';

function ErrorPage({ initialState }) {
  const { t } = useTranslation('error');

  const { error } = initialState;

  let icon;
  let status;
  let title;
  let subtitle;

  const handleBackClick = () => {
    window.history.back();
  };

  const handleHomeClick = () => {
    window.location = routes.getHomeUrl();
  };

  switch (error?.status) {
    case HTTP_STATUS.notFound:
      status = EMPTY_STATE_STATUS.info;
      icon = <FileSearchIcon aria-label="file-search" />;
      title = t('notFoundEmptyStateTitle');
      subtitle = t('notFoundEmptyStateSubtitle');
      break;
    case HTTP_STATUS.badRequest:
      status = EMPTY_STATE_STATUS.error;
      icon = <AlertCircleFilledIcon aria-label="exclamation-circle" />;
      title = t('badRequestEmptyStateTitle');
      subtitle = t('badRequestEmptyStateSubtitle');
      break;
    case HTTP_STATUS.unauthorized:
    case HTTP_STATUS.forbidden:
      icon = <BanIcon aria-label="stop" />;
      status = EMPTY_STATE_STATUS.error;
      title = t('unauthorizedEmptyStateTitle');
      subtitle = t('unauthorizedEmptyStateSubtitle');
      break;
    case HTTP_STATUS.internalServerError:
    default:
      icon = <AlertCircleFilledIcon aria-label="exclamation-circle" />;
      status = EMPTY_STATE_STATUS.error;
      title = t('internalErrorEmptyStateTitle');
      subtitle = t('internalErrorEmptyStateSubtitle');
      break;
  }

  return (
    <PageTemplate fullScreen>
      <div className="ErrorPage">
        <EmptyState icon={icon} title={title} subtitle={subtitle} status={status} />
        <div className="grid grid-flow-col justify-center gap-[15px]">
          <Button onClick={handleBackClick}>
            <ArrowLeftIcon aria-label="arrow-left" />
            {t('common:back')}
          </Button>
          <Button variant="outline" onClick={handleHomeClick}>
            <HouseIcon aria-label="home" />
            {t('homeButton')}
          </Button>
        </div>
        {!!error.stack && (
          <div className="mt-[100px] grid grid-flow-row gap-5 [font-family:var(--oma-code-font-family)] text-(length:--oma-font-size-sm) leading-normal-em">
            <div>Message: {error.message}</div>
            <div>{error.stack}</div>
          </div>
        )}
      </div>
    </PageTemplate>
  );
}

ErrorPage.propTypes = {
  initialState: PropTypes.shape({
    error: PropTypes.shape({
      name: PropTypes.string.isRequired,
      status: PropTypes.oneOf(Object.values(HTTP_STATUS)).isRequired,
      message: PropTypes.string,
      stack: PropTypes.string
    })
  }).isRequired
};

export default ErrorPage;
