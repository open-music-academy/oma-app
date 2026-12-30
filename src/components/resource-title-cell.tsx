import type { ClientDocumentRating, ClientUser } from '../ui/client-types.ts';
import React from 'react';
import routes from '../utils/routes.ts';
import { useTranslation } from 'react-i18next';
import { useDateFormat } from './locale-context.tsx';
import ResourceInfoCell from './resource-info-cell.tsx';

type ResourceTitleCellProps = {
  title: string;
  shortDescription: string;
  url?: string | null;
  documentRating?: ClientDocumentRating | null;
  createdOn: string;
  createdBy: ClientUser;
  updatedOn: string;
  updatedBy: ClientUser;
  deletedOn?: string | null;
  deletedBy?: ClientUser | null;
  expiresOn?: string | null;
};

function ResourceTitleCell({
  title,
  shortDescription,
  url = null,
  documentRating = null,
  createdOn,
  createdBy,
  updatedOn,
  updatedBy,
  deletedOn = null,
  deletedBy = null,
  expiresOn = null
}: ResourceTitleCellProps) {
  const { formatDate } = useDateFormat();
  const { t } = useTranslation('resourceTitleCell');

  return (
    <ResourceInfoCell
      title={title}
      shortDescription={shortDescription}
      url={url}
      documentRating={documentRating}
      subtext={
        <div className="ResourceTitleCell grid grid-flow-row gap-[5px]">
          <div>
            <span>{`${t('common:createdOnDateBy', { date: formatDate(createdOn) })} `}</span>
            <a href={routes.getUserProfileUrl(createdBy._id)}>{createdBy.displayName}</a>
          </div>
          <div>
            <span>{`${t('common:updatedOnDateBy', { date: formatDate(updatedOn) })} `}</span>
            <a href={routes.getUserProfileUrl(updatedBy._id)}>{updatedBy.displayName}</a>
          </div>
          {!!deletedOn && !!deletedBy && (
            <div>
              <span>{`${t('common:deletedOnDateBy', { date: formatDate(deletedOn) })} `}</span>
              <a href={routes.getUserProfileUrl(deletedBy._id)}>{deletedBy.displayName}</a>
            </div>
          )}
          {!!expiresOn && (
            <div className="font-bold text-warning-dark">
              <span>{`${t('expiresOn', { date: formatDate(expiresOn) })} `}</span>
            </div>
          )}
        </div>
      }
    />
  );
}

export default ResourceTitleCell;
