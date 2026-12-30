import { firstBy } from 'thenby';
import type { TFunction } from 'i18next';
import permissions, { hasUserPermission } from '../domain/permissions.ts';
import { getViewportMeasurementsForElement, tryBringElementIntoView } from '../ui/browser-helper.js';
import {
  isRoomOwner,
  isRoomOwnerOrInvitedCollaborator,
  isRoomOwnerOrInvitedMember,
  type RoomWithMembers
} from './room-utils.ts';

// Documents from the database and, on the client, from the page data
type DocumentAccessData = {
  _id?: string;
  roomId?: string | null;
  roomContext?: { draft?: boolean } | null;
  publicContext?: {
    archived?: boolean;
    protected?: boolean;
    allowedEditors?: (string | { _id: string })[];
  } | null;
};

type UserAccessData = { _id: string; role?: string; favorites?: { id: string }[] } | null | undefined;

type DocumentAccess = {
  user?: UserAccessData;
  doc: DocumentAccessData;
  room?: RoomWithMembers | null;
};

const DATA_ATTRIBUTE_SECTION_KEY = 'data-section-key';
const DATA_ATTRIBUTE_SECTION_TYPE = 'data-section-type';
const DATA_ATTRIBUTE_SECTION_REVISION = 'data-section-revision';

const DOCUMENT_EDIT_RESTRICTION_REASON = {
  none: 'none',
  room: 'room',
  draft: 'draft',
  archived: 'archived',
  protected: 'protected',
  anonymous: 'anonymous'
};

function userIsAllowedEditor({ user, doc }: { user: { _id: string }; doc: DocumentAccessData }) {
  // Check against potentially client-data-mapped user as well as pure string IDs (DB model):
  return (doc.publicContext!.allowedEditors || [])
    .map(item => (typeof item === 'object' ? item._id : item))
    .includes(user._id);
}

function getEditDocumentRestrictionReason({ user, doc, room }: DocumentAccess) {
  if (!doc || (doc.roomId && !room) || (!doc.roomId && room)) {
    throw new Error('Inconsistent arguments');
  }

  if (!user) {
    return DOCUMENT_EDIT_RESTRICTION_REASON.anonymous;
  }

  if (room) {
    if (doc.roomContext!.draft && !isRoomOwner({ room, userId: user?._id })) {
      return DOCUMENT_EDIT_RESTRICTION_REASON.draft;
    }

    return isRoomOwnerOrInvitedCollaborator({ room, userId: user?._id })
      ? DOCUMENT_EDIT_RESTRICTION_REASON.none
      : DOCUMENT_EDIT_RESTRICTION_REASON.room;
  }

  if (doc.publicContext!.archived) {
    return DOCUMENT_EDIT_RESTRICTION_REASON.archived;
  }

  if (
    doc.publicContext!.protected
    && !hasUserPermission(user, permissions.MANAGE_PROTECTED_CONTENT)
    && !userIsAllowedEditor({ user, doc })
  ) {
    return DOCUMENT_EDIT_RESTRICTION_REASON.protected;
  }

  return DOCUMENT_EDIT_RESTRICTION_REASON.none;
}

export function getEditDocRestrictionTooltip({ t, user, doc, room }: DocumentAccess & { t: TFunction }) {
  const restrictionReason = getEditDocumentRestrictionReason({ user, doc, room });
  switch (restrictionReason) {
    case DOCUMENT_EDIT_RESTRICTION_REASON.anonymous:
      return t('editRestrictionTooltip_anonymous');
    case DOCUMENT_EDIT_RESTRICTION_REASON.protected:
      return t('editRestrictionTooltip_protected');
    case DOCUMENT_EDIT_RESTRICTION_REASON.archived:
      return t('editRestrictionTooltip_archive');
    case DOCUMENT_EDIT_RESTRICTION_REASON.room:
      return t('editRestrictionTooltip_room');
    default:
      return null;
  }
}

export function getFavoriteActionTooltip({
  t,
  user,
  doc
}: {
  t: TFunction;
  user: UserAccessData;
  doc: { _id: string };
}) {
  if (!user) {
    return t('favoriteRestrictionTooltip');
  }
  const isFavoriteDocument = user.favorites!.find(favorite => favorite.id === doc._id);
  return isFavoriteDocument ? t('common:removeFavorite') : t('common:addFavorite');
}

export function canViewDocument({ user, doc, room }: DocumentAccess) {
  if (!doc || (doc.roomId && !room) || (!doc.roomId && room)) {
    throw new Error('Inconsistent arguments');
  }

  if (room) {
    return doc.roomContext!.draft
      ? isRoomOwner({ room, userId: user?._id })
      : isRoomOwnerOrInvitedMember({ room, userId: user?._id });
  }

  if (doc.publicContext!.archived && !hasUserPermission(user, permissions.MANAGE_PUBLIC_CONTENT)) {
    return false;
  }

  return true;
}

export function canEditDocument({ user, doc, room }: DocumentAccess) {
  const restrictionReason = getEditDocumentRestrictionReason({ user, doc, room });
  return restrictionReason === DOCUMENT_EDIT_RESTRICTION_REASON.none;
}

export function canRestoreDocumentRevisions({ user, doc, room }: DocumentAccess) {
  if (!doc || (doc.roomId && !room)) {
    throw new Error('Inconsistent arguments');
  }

  if (!user) {
    return false;
  }

  if (room) {
    if (doc.roomContext!.draft && !isRoomOwner({ room, userId: user?._id })) {
      return false;
    }

    return isRoomOwnerOrInvitedCollaborator({ room, userId: user?._id });
  }

  if (doc.publicContext && !hasUserPermission(user, permissions.MANAGE_PUBLIC_CONTENT)) {
    return false;
  }

  return true;
}

export function findCurrentlyWorkedOnSectionKey() {
  if (!window.scrollY) {
    return null;
  }

  const measurements = [...window.document.body.querySelectorAll(`[${DATA_ATTRIBUTE_SECTION_KEY}]`)].map(element => ({
    element,
    ...getViewportMeasurementsForElement(element)
  }));

  if (!measurements.length) {
    return null;
  }

  if (measurements.length === 1) {
    return measurements[0].element.getAttribute(DATA_ATTRIBUTE_SECTION_KEY);
  }

  const firstElementStartingInViewport = measurements.find(m => m.elementTopIsInViewport);
  if (firstElementStartingInViewport) {
    return firstElementStartingInViewport.element.getAttribute(DATA_ATTRIBUTE_SECTION_KEY);
  }

  const elementCoveringMostViewport = measurements.sort(firstBy(x => x.viewportCoverage, 'desc'))[0];
  if (elementCoveringMostViewport) {
    return elementCoveringMostViewport.element.getAttribute(DATA_ATTRIBUTE_SECTION_KEY);
  }

  return null;
}

export function tryBringSectionIntoView(sectionKey: string) {
  tryBringElementIntoView(`[${DATA_ATTRIBUTE_SECTION_KEY}="${sectionKey}"]`);
}

export function getSectionElementDataAttributes(section: { key: string; type: string; revision?: string }) {
  return {
    [DATA_ATTRIBUTE_SECTION_KEY]: section.key,
    [DATA_ATTRIBUTE_SECTION_TYPE]: section.type,
    [DATA_ATTRIBUTE_SECTION_REVISION]: section.revision
  };
}

export function getDocumentRevisionVersionInfo(
  documentRevisions: { _id: string; createdOn: string | Date }[],
  documentRevisionId: string
) {
  const sortedDocumentRevisions = [...documentRevisions].sort(firstBy(r => r.createdOn, 'desc'));
  const documentRevisionIndex = sortedDocumentRevisions.findIndex(r => r._id === documentRevisionId);

  return {
    version: documentRevisions.length - documentRevisionIndex,
    isLatestVersion: documentRevisionIndex === 0
  };
}

export function getVersionedDocumentRevisions<T extends { order: number }>(documentRevisions: T[], t: TFunction) {
  return [...documentRevisions].sort(firstBy(x => x.order, 'desc')).map((revision, index) => {
    const isLatestVersion = index === 0;
    const version = documentRevisions.length - index;
    const latestVersionText = isLatestVersion ? ` (${t('common:latest')})` : '';
    const versionText = `${t('common:version')} ${version}${latestVersionText}`;

    return {
      ...revision,
      version,
      versionText,
      isLatestVersion
    };
  });
}
