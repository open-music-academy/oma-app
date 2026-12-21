import React from 'react';
import { Tooltip } from './tooltip.tsx';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import { InboxIcon, KeyIcon, ShieldCheckIcon, UsersGroupIcon } from './icons/icons.tsx';

function DocumentBadgesCell({ publicContext }) {
  const { t } = useTranslation('documentBadgesCell');

  return (
    <div className="DocumentBadgesCell grid auto-cols-max grid-flow-col items-center gap-control">
      {!!publicContext.archived && (
        <Tooltip title={t('archivedDocumentBadge')}>
          <InboxIcon aria-label="inbox" className="u-large-badge" />
        </Tooltip>
      )}
      {!!publicContext.verified && (
        <Tooltip title={t('common:verifiedDocumentBadge')}>
          <ShieldCheckIcon aria-label="safety-certificate" className="u-large-badge" />
        </Tooltip>
      )}
      {!!publicContext.protected && (
        <Tooltip title={t('protectedDocumentBadge')}>
          <KeyIcon aria-label="key" className="u-large-badge" />
        </Tooltip>
      )}
      {!!publicContext.allowedEditors.length && (
        <Tooltip title={t('allowedEditorsBadge')}>
          <UsersGroupIcon aria-label="team" className="u-large-badge" />
        </Tooltip>
      )}
    </div>
  );
}

DocumentBadgesCell.propTypes = {
  publicContext: PropTypes.shape({
    archived: PropTypes.bool.isRequired,
    verified: PropTypes.bool.isRequired,
    protected: PropTypes.bool.isRequired,
    allowedEditors: PropTypes.array.isRequired
  }).isRequired
};

export default DocumentBadgesCell;
