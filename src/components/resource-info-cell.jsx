import { Tooltip } from './tooltip.tsx';
import PropTypes from 'prop-types';
import React, { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import DocumentRating from './document-rating.jsx';
import { ShieldCheckIcon } from './icons/icons.tsx';
import { documentRatingBasicShape } from '../ui/default-prop-types.js';

function ResourceInfoCell({
  title,
  url = null,
  shortDescription,
  subtext,
  documentRating = null,
  verified = false,
  onTitleClick = null
}) {
  const { t } = useTranslation('resourceInfoCell');

  const titleContent = (
    <Fragment>
      {!!verified && (
        <Tooltip title={t('common:verifiedDocumentBadge')}>
          <ShieldCheckIcon
            aria-label="safety-certificate"
            className="pr-2.5 text-(length:--oma-font-size-lg) text-primary!"
          />
        </Tooltip>
      )}
      {title}
    </Fragment>
  );

  const titleElement = url ? (
    <a className="ResourceInfoCell-title text-[1.25em] font-bold" href={url} onClick={onTitleClick}>
      {titleContent}
    </a>
  ) : (
    <span className="ResourceInfoCell-title text-[1.25em] font-bold">{titleContent}</span>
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

ResourceInfoCell.propTypes = {
  title: PropTypes.string.isRequired,
  url: PropTypes.string,
  shortDescription: PropTypes.string.isRequired,
  subtext: PropTypes.node.isRequired,
  documentRating: documentRatingBasicShape,
  verified: PropTypes.bool,
  onTitleClick: PropTypes.func
};

export default ResourceInfoCell;
