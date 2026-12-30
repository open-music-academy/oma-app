import React from 'react';
import { Button } from '../ui/button.tsx';
import routes from '../../utils/routes.ts';
import { useTranslation } from 'react-i18next';
import PageTemplate from '../page-template.tsx';
import { HTTP_STATUS } from '../../domain/constants.ts';
import EmptyState, { EMPTY_STATE_STATUS } from '../empty-state.tsx';
import { IconArrowLeft, IconAlertCircleFilled, IconFileSearch, IconHome, IconBan } from '../icons/icons.tsx';

// What the server tells about an error; the stack only for errors that may be shown
type ErrorData = { name: string; status: number; message?: string; stack?: string };

type ErrorPageProps = {
  initialState: { error: ErrorData };
};

function ErrorPage({ initialState }: ErrorPageProps) {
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
    window.location.href = routes.getHomeUrl();
  };

  switch (error?.status) {
    case HTTP_STATUS.notFound:
      status = EMPTY_STATE_STATUS.info;
      icon = <IconFileSearch />;
      title = t('notFoundEmptyStateTitle');
      subtitle = t('notFoundEmptyStateSubtitle');
      break;
    case HTTP_STATUS.badRequest:
      status = EMPTY_STATE_STATUS.error;
      icon = <IconAlertCircleFilled />;
      title = t('badRequestEmptyStateTitle');
      subtitle = t('badRequestEmptyStateSubtitle');
      break;
    case HTTP_STATUS.unauthorized:
    case HTTP_STATUS.forbidden:
      icon = <IconBan />;
      status = EMPTY_STATE_STATUS.error;
      title = t('unauthorizedEmptyStateTitle');
      subtitle = t('unauthorizedEmptyStateSubtitle');
      break;
    case HTTP_STATUS.internalServerError:
    default:
      icon = <IconAlertCircleFilled />;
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
            <IconArrowLeft />
            {t('common:back')}
          </Button>
          <Button variant="outline" onClick={handleHomeClick}>
            <IconHome />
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

export default ErrorPage;
