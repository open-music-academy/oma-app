import type { ReactNode } from 'react';
import type { ClientDocumentRating } from '../ui/client-types.ts';
import { Tooltip } from './tooltip.tsx';
import React, { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import DocumentRating from './document-rating.tsx';
import { IconShieldCheck } from './icons/icons.tsx';

type ResourceInfoCellProps = {
  title: string;
  url?: string | null;
  shortDescription: string;
  subtext: ReactNode;
  documentRating?: Pick<ClientDocumentRating, 'ratingsCount' | 'ratingsCountPerValue' | 'averageRatingValue'> | null;
  verified?: boolean;
  onTitleClick?: (() => void) | null;
};

function ResourceInfoCell({
  title,
  url = null,
  shortDescription,
  subtext,
  documentRating = null,
  verified = false,
  onTitleClick = null
}: ResourceInfoCellProps) {
  const { t } = useTranslation('resourceInfoCell');

  const titleContent = (
    <Fragment>
      {!!verified && (
        <Tooltip title={t('common:verifiedDocumentBadge')}>
          <IconShieldCheck aria-label="Verified" className="pr-2.5 text-(length:--oma-font-size-lg) text-primary" />
        </Tooltip>
      )}
      {title}
    </Fragment>
  );

  const titleElement = url ? (
    <a className="text-[1.25em] font-bold no-underline" href={url} onClick={onTitleClick || undefined}>
      {titleContent}
    </a>
  ) : (
    <span className="text-[1.25em] font-bold">{titleContent}</span>
  );

  return (
    <div className="ResourceInfoCell">
      <div className="block w-full">
        <div>
          {titleElement}
          {!!documentRating && (
            <div className="mb-[0.4em]">
              <DocumentRating
                small
                oneLine
                value={documentRating.averageRatingValue}
                totalCount={documentRating.ratingsCount}
              />
            </div>
          )}
          {!!shortDescription && (
            <div className="mt-[0.2em] text-[color-mix(in_srgb,var(--oma-text)_80%,transparent)]">
              {shortDescription}
            </div>
          )}
          <div className="mt-[0.75em] text-[0.9em] text-foreground-secondary">{subtext}</div>
        </div>
      </div>
    </div>
  );
}

export default ResourceInfoCell;
