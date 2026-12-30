import type { ClientMediaLibraryItemUsage } from '../../ui/client-types.ts';
import routes from '../../utils/routes.ts';
import slugify from '@sindresorhus/slugify';
import { Modal } from '../modal.tsx';
import { Spin } from '../spin.tsx';
import { Tooltip } from '../tooltip.tsx';
import { IconExternalLink, IconHelpCircle } from '../icons/icons.tsx';
import { Trans, useTranslation } from 'react-i18next';
import { useSessionAwareApiClient } from '../../ui/api-helper.ts';
import React, { Fragment, useEffect, useRef, useState } from 'react';
import MediaLibraryApiClient from '../../api-clients/media-library-api-client.ts';
import { getResourceIconByResourceType, getResourceType } from '../../utils/resource-utils.ts';
import { modalClassName, modalBodyClassName } from '../utility-classes.ts';

type PublicUsage = ClientMediaLibraryItemUsage['publicUsage'];

type MediaLibraryItemUsageModalProps = {
  mediaLibraryItemName?: string | null;
  isOpen: boolean;
  onClose: () => void;
};

function MediaLibraryItemUsageModal({ mediaLibraryItemName = null, isOpen, onClose }: MediaLibraryItemUsageModalProps) {
  const [usage, setUsage] = useState<ClientMediaLibraryItemUsage | null>(null);
  const displayedMediaLibraryItemName = useRef<string>(null);
  const { t } = useTranslation('mediaLibraryItemUsageModal');
  const mediaLibraryApiClient = useSessionAwareApiClient(MediaLibraryApiClient);

  displayedMediaLibraryItemName.current = isOpen ? mediaLibraryItemName : null;

  useEffect(() => {
    if (!isOpen || !mediaLibraryItemName) {
      setUsage(null);
      return;
    }

    (async () => {
      const newUsage = await mediaLibraryApiClient.getMediaLibraryItemUsage({ mediaLibraryItemName });
      if (mediaLibraryItemName === displayedMediaLibraryItemName.current) {
        setUsage(newUsage);
      }
    })();
    setUsage(null);
  }, [mediaLibraryItemName, isOpen, mediaLibraryApiClient]);

  const renderNotUsed = () => {
    return <div className="text-(length:--oma-font-size-sm) italic">{t('notUsed')}</div>;
  };

  const renderPublicUsages = (links: { key: string; href: string; text: string }[]) => {
    if (!links.length) {
      return renderNotUsed();
    }

    return (
      <Fragment>
        {links.map(link => (
          <div key={link.key} className="line-clamp-1 text-(length:--oma-font-size-sm)">
            <IconExternalLink />
            &nbsp;
            <a title={link.text} href={link.href} target="_blank" rel="noreferrer noopener">
              {link.text}
            </a>
          </div>
        ))}
      </Fragment>
    );
  };

  const renderDocuments = (documents: PublicUsage['nonArchivedDocuments']) =>
    renderPublicUsages(
      documents.map(document => ({
        key: document._id,
        href: routes.getDocUrl({ id: document._id, slug: document.slug }),
        text: document.title
      }))
    );

  const renderFirstAffectedRevisions = (documents: PublicUsage['nonArchivedDocumentsWithHistory']) =>
    renderPublicUsages(
      documents.map(document => ({
        key: document._id,
        href: routes.getDocumentRevisionUrl(document.firstAffectedRevisionId),
        text: document.title
      }))
    );

  const renderDocumentCategories = (categories: PublicUsage['documentCategories']) =>
    renderPublicUsages(
      categories.map(category => ({
        key: category._id,
        href: routes.getDocumentCategoryUrl({ id: category._id, slug: slugify(category.name) }),
        text: category.name
      }))
    );

  const renderUsers = (users: PublicUsage['users']) =>
    renderPublicUsages(
      users.map(user => ({
        key: user!._id,
        href: routes.getUserProfileUrl(user!._id),
        text: user!.displayName
      }))
    );

  const renderSettingCount = (settingCount: number) => {
    if (!settingCount) {
      return renderNotUsed();
    }

    return (
      <div className="text-(length:--oma-font-size-sm)">
        <Trans t={t} i18nKey="settingsUsageDetails" values={{ count: settingCount }} components={[<b key="bold" />]} />
      </div>
    );
  };

  const renderPrivateUsage = (privateUsage: ClientMediaLibraryItemUsage['privateUsage']) => {
    if (!privateUsage.roomContentCount && !privateUsage.roomDocumentCount && !privateUsage.roomCount) {
      return renderNotUsed();
    }

    return (
      <div className="text-(length:--oma-font-size-sm)">
        <Trans t={t} i18nKey="privateUsageDetails" values={privateUsage} components={[<b key="bold" />]} />
      </div>
    );
  };

  const renderItemName = () => {
    if (!mediaLibraryItemName) {
      return null;
    }

    const resourceType = getResourceType(mediaLibraryItemName);
    const Icon = getResourceIconByResourceType({ resourceType });
    return (
      <div className="mt-[calc(2*var(--oma-content-padding))] line-clamp-1 text-center font-bold">
        <Icon />
        &nbsp;
        {mediaLibraryItemName}
      </div>
    );
  };

  const renderSubtitle = (text: string, tooltipText: string | null = null) => {
    return (
      <div className="mt-control-wide text-(length:--oma-font-size-sm) font-bold">
        {text}
        {!!tooltipText && (
          <Fragment>
            &nbsp;&nbsp;
            <Tooltip title={tooltipText}>
              <IconHelpCircle aria-label="Help" className="cursor-help text-secondary-dark" />
            </Tooltip>
          </Fragment>
        )}
      </div>
    );
  };

  return (
    <Modal
      title={t('title')}
      className={modalClassName}
      width="800px"
      open={isOpen}
      onCancel={onClose}
      footer={null}
      closable
    >
      <div className={`MediaLibraryItemUsageModal ${modalBodyClassName}`}>
        {renderItemName()}
        {!!usage && (
          <Fragment>
            <div className="mt-[calc(2*var(--oma-content-padding))] mb-control-wide [border-bottom:1px_solid_var(--oma-primary-dark)] font-bold text-primary-dark">
              {t('publicUsage')}
            </div>
            {renderSubtitle(t('nonArchivedDocuments'), t('nonArchivedDocumentsTooltip'))}
            {renderDocuments(usage.publicUsage.nonArchivedDocuments)}
            {renderSubtitle(t('nonArchivedDocumentsWithHistory'), t('nonArchivedDocumentsWithHistoryTooltip'))}
            {renderFirstAffectedRevisions(usage.publicUsage.nonArchivedDocumentsWithHistory)}
            {renderSubtitle(t('archivedDocumentsWithHistory'), t('archivedDocumentsWithHistoryTooltip'))}
            {renderDocuments(usage.publicUsage.archivedDocumentsWithHistory)}
            {renderSubtitle(t('documentCategories'))}
            {renderDocumentCategories(usage.publicUsage.documentCategories)}
            {renderSubtitle(t('users'))}
            {renderUsers(usage.publicUsage.users)}
            {renderSubtitle(t('settings'))}
            {renderSettingCount(usage.publicUsage.settingCount)}
            <div className="mt-[calc(2*var(--oma-content-padding))] mb-control-wide [border-bottom:1px_solid_var(--oma-primary-dark)] font-bold text-primary-dark">
              {t('privateUsage')}
            </div>
            {renderPrivateUsage(usage.privateUsage)}
          </Fragment>
        )}
        {!usage && (
          <div className="grid min-h-[400px]">
            <Spin size="large">&nbsp;</Spin>
          </div>
        )}
      </div>
    </Modal>
  );
}

export default MediaLibraryItemUsageModal;
