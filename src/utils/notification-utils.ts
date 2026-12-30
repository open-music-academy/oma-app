import cloneDeep from './clone-deep.ts';
import type { DbRoom } from '../domain/schemas/room-schemas.ts';
import type { DbUser } from '../domain/schemas/user-schemas.ts';
import type { DbEvent } from '../domain/schemas/event-schemas.ts';
import type { DbNotification } from '../domain/schemas/notification-schemas.ts';
import type { DbDocumentInput } from '../domain/schemas/document-input-schemas.ts';
import { isRoomOwnerOrInvitedCollaborator, isRoomOwnerOrInvitedMember } from './room-utils.ts';
import type { DbDocument, DbDocumentRevision } from '../domain/schemas/document-schemas.ts';
import { EVENT_TYPE, FAVORITE_TYPE, NOTIFICATION_REASON, type NotificationReason } from '../domain/constants.ts';

type Reasons = Set<NotificationReason>;

// What an event refers to; null if it was deleted in the meantime
type EventData = {
  event: DbEvent;
  documentRevision?: DbDocumentRevision | null;
  document?: DbDocument | null;
  documentInput?: DbDocumentInput | null;
  room?: DbRoom | null;
  notifiedUser: DbUser;
};

export type NotificationGroup = {
  notificationIds: string[];
  eventType: DbNotification['eventType'];
  eventParams: DbNotification['eventParams'];
  firstCreatedOn: Date;
  lastCreatedOn: Date;
};

function shouldProcessEvent({ event, documentRevision, document, documentInput, room, notifiedUser }: EventData) {
  let dataEntryWasDeleted: boolean;

  switch (event.type) {
    case EVENT_TYPE.documentRevisionCreated:
      dataEntryWasDeleted =
        !document || !!(document.roomId && !room) || !!(room && !document.roomId) || !documentRevision;
      break;
    case EVENT_TYPE.documentCommentCreated:
      dataEntryWasDeleted = !document || !!(document.roomId && !room) || !!(room && !document.roomId);
      break;
    case EVENT_TYPE.roomMessageCreated:
      dataEntryWasDeleted = !room || !room.messages.find(message => message.key === event.params.roomMessageKey);
      break;
    case EVENT_TYPE.documentInputCreated:
    case EVENT_TYPE.documentInputCommentCreated:
      dataEntryWasDeleted = !documentInput || !document || !room;
      break;
    default:
      throw new Error(`Unexpected event type '${(event as DbEvent).type}'`);
  }

  if (dataEntryWasDeleted) {
    return false;
  }

  const eventCreatedBeforeUserRegistration = (notifiedUser as { createdOn?: Date }).createdOn! > event.createdOn;
  if (eventCreatedBeforeUserRegistration) {
    return false;
  }

  const eventTriggeredByNotifiedUser = event.params.userId === notifiedUser._id;
  if (eventTriggeredByNotifiedUser) {
    return false;
  }

  const draftRoomDocument = documentRevision?.roomContext?.draft || document?.roomContext?.draft;
  if (draftRoomDocument) {
    return false;
  }

  if (room && !isRoomOwnerOrInvitedMember({ room, userId: notifiedUser._id })) {
    return false;
  }

  return true;
}

function collectRoomMembershipReasonsAfterDocumentEvent({
  reasons,
  room,
  notifiedUser
}: Pick<EventData, 'room' | 'notifiedUser'> & { reasons: Reasons }) {
  if (room && isRoomOwnerOrInvitedMember({ room, userId: notifiedUser._id })) {
    reasons.add(NOTIFICATION_REASON.roomMembership);
  }
}

function collectRoomMembershipReasonsAfterRoomEvent({
  reasons,
  room,
  notifiedUser
}: Pick<EventData, 'room' | 'notifiedUser'> & { reasons: Reasons }) {
  if (room && isRoomOwnerOrInvitedMember({ room, userId: notifiedUser._id })) {
    reasons.add(NOTIFICATION_REASON.roomMembership);
  }
}

function collectFavoriteReasonsAfterDocumentEvent({
  reasons,
  event,
  documentId,
  roomId,
  notifiedUser
}: Pick<EventData, 'event' | 'notifiedUser'> & {
  reasons: Reasons;
  documentId: string;
  roomId: string | null;
}) {
  for (const favorite of notifiedUser.favorites) {
    if (roomId && favorite.type === FAVORITE_TYPE.room && favorite.id === roomId) {
      reasons.add(NOTIFICATION_REASON.roomFavorite);
    }

    if (favorite.type === FAVORITE_TYPE.document && favorite.id === documentId) {
      reasons.add(NOTIFICATION_REASON.documentFavorite);
    }

    if (favorite.type === FAVORITE_TYPE.user && favorite.id === event.params.userId) {
      reasons.add(NOTIFICATION_REASON.userFavorite);
    }
  }
}

function collectFavoriteReasonsAfterRoomEvent({
  reasons,
  roomId,
  notifiedUser
}: Pick<EventData, 'notifiedUser'> & { reasons: Reasons; roomId: string }) {
  for (const favorite of notifiedUser.favorites) {
    if (roomId && favorite.type === FAVORITE_TYPE.room && favorite.id === roomId) {
      reasons.add(NOTIFICATION_REASON.roomFavorite);
    }
  }
}

function collectAuthorReasonAfterDocumentInputEvent({
  reasons,
  documentInput,
  notifiedUser
}: Pick<EventData, 'notifiedUser'> & {
  reasons: Reasons;
  documentInput: DbDocumentInput;
}) {
  if (documentInput.createdBy === notifiedUser._id) {
    reasons.add(NOTIFICATION_REASON.documentInputAuthor);
  }
}

function collectRoomMembershipReasonsAfterDocumentInputEvent({
  reasons,
  room,
  notifiedUser
}: Pick<EventData, 'room' | 'notifiedUser'> & { reasons: Reasons }) {
  if (room && isRoomOwnerOrInvitedCollaborator({ room, userId: notifiedUser._id })) {
    reasons.add(NOTIFICATION_REASON.roomMembership);
  }
}

function determineNotificationReasonsForDocumentRevisionCreatedEvent({
  event,
  documentRevision,
  document,
  room,
  notifiedUser
}: EventData) {
  if (!shouldProcessEvent({ event, documentRevision, document, room, notifiedUser })) {
    return [];
  }

  const reasons = new Set<NotificationReason>();

  collectRoomMembershipReasonsAfterDocumentEvent({ reasons, room, notifiedUser });
  collectFavoriteReasonsAfterDocumentEvent({
    reasons,
    event,
    documentId: document!._id,
    roomId: room?._id || null,
    notifiedUser
  });

  return [...reasons];
}

function determineNotificationReasonsForDocumentCommentCreatedEvent({
  event,
  document,
  room,
  notifiedUser
}: EventData) {
  if (!shouldProcessEvent({ event, documentRevision: null, document, room, notifiedUser })) {
    return [];
  }

  const reasons = new Set<NotificationReason>();

  collectRoomMembershipReasonsAfterDocumentEvent({ reasons, room, notifiedUser });
  collectFavoriteReasonsAfterDocumentEvent({
    reasons,
    event,
    documentId: document!._id,
    roomId: room?._id || null,
    notifiedUser
  });

  return [...reasons];
}

function determineNotificationReasonsForRoomMessageCreatedEvent({ event, room, notifiedUser }: EventData) {
  if (!shouldProcessEvent({ event, room, notifiedUser })) {
    return [];
  }

  const reasons = new Set<NotificationReason>();

  collectRoomMembershipReasonsAfterRoomEvent({ reasons, room, notifiedUser });
  collectFavoriteReasonsAfterRoomEvent({ reasons, roomId: room!._id, notifiedUser });

  return [...reasons];
}

function determineNotificationReasonsForDocumentInputCreatedEvent({
  event,
  documentInput,
  document,
  room,
  notifiedUser
}: EventData) {
  if (!shouldProcessEvent({ event, documentInput, document, room, notifiedUser })) {
    return [];
  }

  const reasons = new Set<NotificationReason>();

  collectRoomMembershipReasonsAfterDocumentInputEvent({ reasons, room, notifiedUser });

  return [...reasons];
}

function determineNotificationReasonsForDocumentInputCommentCreatedEvent({
  event,
  documentInput,
  document,
  room,
  notifiedUser
}: EventData) {
  if (!shouldProcessEvent({ event, documentInput, document, room, notifiedUser })) {
    return [];
  }

  const reasons = new Set<NotificationReason>();

  collectAuthorReasonAfterDocumentInputEvent({ reasons, documentInput: documentInput!, notifiedUser });
  collectRoomMembershipReasonsAfterDocumentInputEvent({ reasons, room, notifiedUser });

  return [...reasons];
}

function _createGroupKey(notification: DbNotification) {
  switch (notification.eventType) {
    case EVENT_TYPE.documentRevisionCreated:
    case EVENT_TYPE.documentCommentCreated:
      return [notification.eventType, notification.eventParams.documentId].join('|');
    case EVENT_TYPE.roomMessageCreated:
      return [notification.eventType, notification.eventParams.roomId, notification.eventParams.roomMessageKey].join(
        '|'
      );
    case EVENT_TYPE.documentInputCreated:
      return [notification.eventType, notification.eventParams.documentInputId].join('|');
    case EVENT_TYPE.documentInputCommentCreated:
      return [
        notification.eventType,
        notification.eventParams.documentInputId,
        (notification as { commentKey?: string }).commentKey
      ].join('|');

    default:
      throw new Error(`Unsupported event type '${(notification as DbNotification).eventType}'`);
  }
}

function groupNotifications(notifications: DbNotification[]) {
  const groups: NotificationGroup[] = [];

  let lastGroupKey: string | null = null;
  for (const notification of notifications) {
    const currentGroupKey = _createGroupKey(notification);
    if (currentGroupKey === lastGroupKey) {
      const lastItem = groups[groups.length - 1];
      lastItem.notificationIds.push(notification._id);
      lastItem.lastCreatedOn = notification.createdOn;
    } else {
      groups.push({
        notificationIds: [notification._id],
        eventType: notification.eventType,
        eventParams: cloneDeep(notification.eventParams),
        firstCreatedOn: notification.createdOn,
        lastCreatedOn: notification.createdOn
      });
    }
    lastGroupKey = currentGroupKey;
  }

  return groups;
}

export default {
  groupNotifications,
  determineNotificationReasonsForRoomMessageCreatedEvent,
  determineNotificationReasonsForDocumentCommentCreatedEvent,
  determineNotificationReasonsForDocumentRevisionCreatedEvent,
  determineNotificationReasonsForDocumentInputCreatedEvent,
  determineNotificationReasonsForDocumentInputCommentCreatedEvent
};
