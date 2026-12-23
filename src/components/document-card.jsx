import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { Card } from './card.tsx';
import { Tooltip } from './tooltip.tsx';
import routes from '../utils/routes.js';
import { useTranslation } from 'react-i18next';
import FavoriteToggle from './favorite-toggle.jsx';
import { useDateFormat } from './locale-context.jsx';
import { FAVORITE_TYPE } from '../domain/constants.js';
import { IconInfoCircle, IconUser } from './icons/icons.tsx';
import { contributedDocumentMetadataShape, favoriteDocumentShape } from '../ui/default-prop-types.js';
import { noop } from '../utils/noop.ts';

function DocumentCard({ doc = null, favoriteDocument = null, onToggleFavorite = noop }) {
  const { formatDate } = useDateFormat();
  const { t } = useTranslation('documentCard');

  const documentId = doc?._id || favoriteDocument?.id;
  const userAccessibleDocument = doc || favoriteDocument?.data;

  const handleCardClick = () => {
    if (userAccessibleDocument) {
      window.location = routes.getDocUrl({ id: documentId });
    }
  };

  const renderTitle = () => {
    const title = userAccessibleDocument?.title || t('common:documentNotAvailable');

    const classes = classNames(
      'truncate text-left font-bold text-(length:--oma-font-size)',
      userAccessibleDocument ? 'cursor-pointer' : 'pointer-events-none cursor-default text-foreground-secondary italic'
    );

    return (
      <div className={classes} onClick={handleCardClick}>
        {title}
      </div>
    );
  };

  const renderUserAction = tooltip => {
    return (
      <Tooltip title={tooltip}>
        <div className="cursor-help">
          <IconUser aria-label="user" />
        </div>
      </Tooltip>
    );
  };

  const renderInfoAction = tooltip => {
    return (
      <Tooltip title={tooltip}>
        <div className="cursor-help">
          <IconInfoCircle aria-label="info-circle" />
        </div>
      </Tooltip>
    );
  };

  const actions = [];

  actions.push(
    <div key="favorite">
      <FavoriteToggle
        id={documentId}
        type={FAVORITE_TYPE.document}
        onToggle={isFavorite => onToggleFavorite(documentId, isFavorite)}
      />
    </div>
  );

  if (userAccessibleDocument) {
    const contributors = userAccessibleDocument.contributors?.map(c => c.displayName).join(', ');

    actions.push(
      renderUserAction(
        <div className="grid grid-flow-row">
          <div>
            {t('common:contributionsBy')} {contributors}.
          </div>
        </div>
      )
    );

    const createdOn = formatDate(userAccessibleDocument.createdOn);
    const updatedOn = formatDate(userAccessibleDocument.updatedOn);
    const createdBy = userAccessibleDocument.createdBy.displayName;
    const updatedBy = userAccessibleDocument.updatedBy.displayName;

    actions.push(
      renderInfoAction(
        <div className="grid grid-flow-row">
          {!!favoriteDocument && (
            <div>{t('common:favoritedByTooltip', { count: favoriteDocument.favoritedByCount })}</div>
          )}
          <div>{t('createdOnDateByUser', { date: createdOn, user: createdBy })}</div>
          <div>{t('updatedOnDateByUser', { date: updatedOn, user: updatedBy })}</div>
        </div>
      )
    );
  }

  const contentClasses = classNames(
    'line-clamp-3 h-[70px]',
    userAccessibleDocument ? 'cursor-pointer' : 'pointer-events-none cursor-default text-foreground-secondary italic'
  );

  return (
    <Card
      className="DocumentCard w-[calc((var(--oma-content-width-wide)-25px-2*var(--oma-page-padding))/2)] phone:max-w-[calc(100vw-2*var(--oma-page-padding))] [&_[data-slot=card-head]]:px-content! [&_[data-slot=card-head]]:py-0! [&_[data-slot=card-body]]:p-content! [&_[data-slot=card-actions]>*]:flex [&_[data-slot=card-actions]>*]:justify-center"
      actions={actions}
      title={renderTitle()}
    >
      <div className={contentClasses} onClick={handleCardClick}>
        <div className="text-(length:--oma-font-size-sm)">
          <div className="line-clamp-3">{userAccessibleDocument?.shortDescription}</div>
        </div>
      </div>
    </Card>
  );
}

DocumentCard.propTypes = {
  doc: contributedDocumentMetadataShape,
  favoriteDocument: PropTypes.shape({
    id: PropTypes.string.isRequired,
    type: PropTypes.string.isRequired,
    setOn: PropTypes.string.isRequired,
    favoritedByCount: PropTypes.number,
    data: favoriteDocumentShape
  }),
  onToggleFavorite: PropTypes.func
};

export default DocumentCard;
