import React from 'react';
import { cn } from 'cn';
import type { ComponentType, ReactNode } from 'react';
import { Card } from './card.tsx';
import { Tooltip } from './tooltip.tsx';
import routes from '../utils/routes.js';
import { useTranslation } from 'react-i18next';
import JsFavoriteToggle from './favorite-toggle.jsx';
import { useDateFormat } from './locale-context.jsx';
import { FAVORITE_TYPE } from '../domain/constants.js';
import { IconInfoCircle, IconUser } from './icons/icons.tsx';
import { noop } from '../utils/noop.ts';

// A document as a tile: its title and short description, with buttons to favorite it and tooltips naming its
// contributors and dates. Two tiles fit a row of the wide content width, or three (`perRow`, the homepage).

type UserInfo = { displayName: string };

export type CardDocument = {
  _id?: string;
  title?: string;
  shortDescription?: string;
  contributors?: UserInfo[];
  createdOn: string;
  updatedOn: string;
  createdBy: UserInfo;
  updatedBy: UserInfo;
};

type FavoriteDocument = {
  id: string;
  type: string;
  setOn: string;
  favoritedByCount?: number;
  data?: CardDocument | null;
};

// JavaScript modules whose inferred types are too narrow (their optional arguments and callbacks)
const FavoriteToggle = JsFavoriteToggle as unknown as ComponentType<{
  id: string | undefined;
  type: string;
  onToggle: (isFavorite: boolean) => void;
}>;
const getDocUrl = routes.getDocUrl as unknown as (args: { id: string | undefined }) => string;

const WIDTH_CLASSES = {
  2: 'w-[calc((var(--oma-content-width-wide)-25px-2*var(--oma-page-padding))/2)]',
  3: 'w-[calc((var(--oma-content-width-wide)-2*25px-2*var(--oma-page-padding))/3)]'
};

type DocumentCardProps = {
  doc?: CardDocument | null;
  favoriteDocument?: FavoriteDocument | null;
  perRow?: 2 | 3;
  onToggleFavorite?: (documentId: string | undefined, isFavorite: boolean) => void;
};

function DocumentCard({ doc = null, favoriteDocument = null, perRow = 2, onToggleFavorite = noop }: DocumentCardProps) {
  const { formatDate } = useDateFormat();
  const { t } = useTranslation('documentCard');

  const documentId = doc?._id || favoriteDocument?.id;
  const userAccessibleDocument = doc || favoriteDocument?.data;

  const handleCardClick = () => {
    if (userAccessibleDocument) {
      window.location.href = getDocUrl({ id: documentId });
    }
  };

  const renderTitle = () => {
    const title = userAccessibleDocument?.title || t('common:documentNotAvailable');

    const classes = cn(
      'truncate text-left font-bold text-(length:--oma-font-size)',
      userAccessibleDocument ? 'cursor-pointer' : 'pointer-events-none cursor-default text-foreground-secondary italic'
    );

    return (
      <div className={classes} onClick={handleCardClick}>
        {title}
      </div>
    );
  };

  const renderUserAction = (tooltip: ReactNode) => {
    return (
      <Tooltip title={tooltip}>
        <div className="cursor-help">
          <IconUser aria-label="User" />
        </div>
      </Tooltip>
    );
  };

  const renderInfoAction = (tooltip: ReactNode) => {
    return (
      <Tooltip title={tooltip}>
        <div className="cursor-help">
          <IconInfoCircle aria-label="Info" />
        </div>
      </Tooltip>
    );
  };

  const actions: ReactNode[] = [];

  actions.push(
    <div key="favorite">
      <FavoriteToggle
        id={documentId}
        type={FAVORITE_TYPE.document}
        onToggle={(isFavorite: boolean) => onToggleFavorite(documentId, isFavorite)}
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

  const contentClasses = cn(
    'line-clamp-3 h-[70px]',
    userAccessibleDocument ? 'cursor-pointer' : 'pointer-events-none cursor-default text-foreground-secondary italic'
  );

  return (
    <Card
      className={cn(WIDTH_CLASSES[perRow], 'phone:max-w-[calc(100vw-2*var(--oma-page-padding))]')}
      variant="tile"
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

export default DocumentCard;
