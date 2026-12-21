import React from 'react';
import { Tooltip } from './tooltip.tsx';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import { InboxIcon, KeyIcon, ShieldCheckIcon, UsersGroupIcon } from './icons/icons.tsx';

// A round badge (formerly u-large-badge). The display and alignment of the icon reset (.anticon) win, as before; the
// cursor is important against the icon's own cursor class.
const largeBadgeClassName =
  'flex h-[32px] w-[32px] cursor-help! items-center justify-center rounded-[50%] bg-background-base! text-(length:--oma-font-size-lg) text-foreground-secondary!';

function DocumentBadgesCell({ publicContext }) {
  const { t } = useTranslation('documentBadgesCell');

  return (
    <div className="DocumentBadgesCell grid auto-cols-max grid-flow-col items-center gap-control">
      {!!publicContext.archived && (
        <Tooltip title={t('archivedDocumentBadge')}>
          <InboxIcon aria-label="inbox" className={largeBadgeClassName} />
        </Tooltip>
      )}
      {!!publicContext.verified && (
        <Tooltip title={t('common:verifiedDocumentBadge')}>
          <ShieldCheckIcon aria-label="safety-certificate" className={largeBadgeClassName} />
        </Tooltip>
      )}
      {!!publicContext.protected && (
        <Tooltip title={t('protectedDocumentBadge')}>
          <KeyIcon aria-label="key" className={largeBadgeClassName} />
        </Tooltip>
      )}
      {!!publicContext.allowedEditors.length && (
        <Tooltip title={t('allowedEditorsBadge')}>
          <UsersGroupIcon aria-label="team" className={largeBadgeClassName} />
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
