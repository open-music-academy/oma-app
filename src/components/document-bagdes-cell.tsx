import React from 'react';
import { Tooltip } from './tooltip.tsx';
import { useTranslation } from 'react-i18next';
import { IconInbox, IconKey, IconShieldCheck, IconUsersGroup } from './icons/icons.tsx';

// A round badge around an icon (formerly u-large-badge)
const largeBadgeClassName =
  'flex h-[32px] w-[32px] cursor-help items-center justify-center rounded-[50%] bg-background-base text-(length:--oma-font-size-lg) text-foreground-secondary';

type DocumentBadgesCellProps = {
  publicContext: {
    archived: boolean;
    verified: boolean;
    protected: boolean;
    allowedEditors: unknown[];
  };
};

function DocumentBadgesCell({ publicContext }: DocumentBadgesCellProps) {
  const { t } = useTranslation('documentBadgesCell');

  return (
    <div className="DocumentBadgesCell grid auto-cols-max grid-flow-col items-center gap-control">
      {!!publicContext.archived && (
        <Tooltip title={t('archivedDocumentBadge')}>
          <span role="img" aria-label="Archived" className={largeBadgeClassName}>
            <IconInbox />
          </span>
        </Tooltip>
      )}
      {!!publicContext.verified && (
        <Tooltip title={t('common:verifiedDocumentBadge')}>
          <span role="img" aria-label="Verified" className={largeBadgeClassName}>
            <IconShieldCheck />
          </span>
        </Tooltip>
      )}
      {!!publicContext.protected && (
        <Tooltip title={t('protectedDocumentBadge')}>
          <span role="img" aria-label="Protected" className={largeBadgeClassName}>
            <IconKey />
          </span>
        </Tooltip>
      )}
      {!!publicContext.allowedEditors.length && (
        <Tooltip title={t('allowedEditorsBadge')}>
          <span role="img" aria-label="Allowed editors" className={largeBadgeClassName}>
            <IconUsersGroup />
          </span>
        </Tooltip>
      )}
    </div>
  );
}

export default DocumentBadgesCell;
