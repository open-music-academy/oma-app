import type { EventType, NotificationReason, ValueOf } from '../domain/constants.ts';
import type { DbNotification } from '../domain/schemas/notification-schemas.ts';
import type { DbUser } from '../domain/schemas/user-schemas.ts';
import type { DbEvent } from '../domain/schemas/event-schemas.ts';
import type { DbLock } from '../stores/lock-store.ts';
import type { JobContext } from './scheduling/job-types.ts';
import dayjs from 'dayjs';
import Logger from '../common/logger.ts';
import uniqueId from '../utils/unique-id.ts';
import LockStore from '../stores/lock-store.ts';
import UserStore from '../stores/user-store.ts';
import RoomStore from '../stores/room-store.ts';
import { serializeError } from 'serialize-error';
import EventStore from '../stores/event-store.ts';
import DocumentStore from '../stores/document-store.ts';
import notificationUtils from '../utils/notification-utils.ts';
import NotificationStore from '../stores/notification-store.ts';
import TransactionRunner from '../stores/transaction-runner.ts';
import DocumentInputStore from '../stores/document-input-store.ts';
import DocumentRevisionStore from '../stores/document-revision-store.ts';
import { EVENT_TYPE, NOTIFICATION_EXPIRATION_IN_MONTHS } from '../domain/constants.ts';

const logger = new Logger(import.meta.url);

const MAX_PROCESSING_ATTEMPTS = 3;

const PROCESSING_RESULT = {
  succeeded: 'succeeded',
  cancelled: 'cancelled',
  failed: 'failed'
} as const;

type EventOfType<Type extends EventType> = Extract<DbEvent, { type: Type }>;

type ProcessingResult = {
  status: ValueOf<typeof PROCESSING_RESULT>;
  notifications: DbNotification[];
};

const createNotificationForEvent = ({
  event,
  user,
  reasons
}: {
  event: DbEvent;
  user: DbUser;
  reasons: NotificationReason[];
}) => {
  return {
    _id: uniqueId.create(),
    notifiedUserId: user._id,
    eventId: event._id,
    eventType: event.type,
    eventParams: event.params,
    reasons,
    createdOn: event.createdOn,
    expiresOn: dayjs(event.createdOn).add(NOTIFICATION_EXPIRATION_IN_MONTHS, 'months').toDate()
    // The type and the parameters belong together, which TypeScript cannot see here
  } as DbNotification;
};

class EventService {
  static dependencies = [
    EventStore,
    NotificationStore,
    UserStore,
    DocumentStore,
    DocumentRevisionStore,
    DocumentInputStore,
    RoomStore,
    LockStore,
    TransactionRunner
  ];

  eventStore: EventStore;
  notificationStore: NotificationStore;
  userStore: UserStore;
  documentStore: DocumentStore;
  documentRevisionStore: DocumentRevisionStore;
  documentInputStore: DocumentInputStore;
  roomStore: RoomStore;
  lockStore: LockStore;
  transactionRunner: TransactionRunner;

  constructor(
    eventStore: EventStore,
    notificationStore: NotificationStore,
    userStore: UserStore,
    documentStore: DocumentStore,
    documentRevisionStore: DocumentRevisionStore,
    documentInputStore: DocumentInputStore,
    roomStore: RoomStore,
    lockStore: LockStore,
    transactionRunner: TransactionRunner
  ) {
    this.eventStore = eventStore;
    this.notificationStore = notificationStore;
    this.userStore = userStore;
    this.documentStore = documentStore;
    this.documentRevisionStore = documentRevisionStore;
    this.documentInputStore = documentInputStore;
    this.roomStore = roomStore;
    this.lockStore = lockStore;
    this.transactionRunner = transactionRunner;
  }

  async _processDocumentRevisionCreatedEvent(
    event: EventOfType<typeof EVENT_TYPE.documentRevisionCreated>,
    context: JobContext
  ) {
    const userIterator = this.userStore.getActiveUsersIterator();

    try {
      const { documentRevisionId, documentId, roomId } = event.params;
      const documentRevision = await this.documentRevisionStore.getDocumentRevisionById(documentRevisionId);
      const document = await this.documentStore.getDocumentById(documentId);
      const room = roomId ? await this.roomStore.getRoomById(roomId) : null;

      const createdNotifications: DbNotification[] = [];
      for await (const user of userIterator) {
        if (context.cancellationRequested) {
          return {
            status: PROCESSING_RESULT.cancelled,
            notifications: []
          };
        }

        const reasons = notificationUtils.determineNotificationReasonsForDocumentRevisionCreatedEvent({
          event,
          documentRevision,
          document,
          room,
          notifiedUser: user
        });

        if (reasons.length) {
          createdNotifications.push(createNotificationForEvent({ event, user, reasons }));
        }
      }

      return {
        status: PROCESSING_RESULT.succeeded,
        notifications: createdNotifications
      };
    } finally {
      await userIterator.close();
    }
  }

  async _processDocumentCommentCreatedEvent(
    event: EventOfType<typeof EVENT_TYPE.documentCommentCreated>,
    context: JobContext
  ) {
    const userIterator = this.userStore.getActiveUsersIterator();

    try {
      const { documentId, roomId } = event.params;
      const document = await this.documentStore.getDocumentById(documentId);
      const room = roomId ? await this.roomStore.getRoomById(roomId) : null;

      const createdNotifications: DbNotification[] = [];
      for await (const user of userIterator) {
        if (context.cancellationRequested) {
          return {
            status: PROCESSING_RESULT.cancelled,
            notifications: []
          };
        }

        const reasons = notificationUtils.determineNotificationReasonsForDocumentCommentCreatedEvent({
          event,
          document,
          room,
          notifiedUser: user
        });

        if (reasons.length) {
          createdNotifications.push(createNotificationForEvent({ event, user, reasons }));
        }
      }

      return {
        status: PROCESSING_RESULT.succeeded,
        notifications: createdNotifications
      };
    } finally {
      await userIterator.close();
    }
  }

  async _processRoomMessageCreatedEvent(event: EventOfType<typeof EVENT_TYPE.roomMessageCreated>, context: JobContext) {
    const userIterator = this.userStore.getActiveUsersIterator();

    try {
      const { roomId } = event.params;
      const room = await this.roomStore.getRoomById(roomId!);

      const createdNotifications: DbNotification[] = [];
      for await (const user of userIterator) {
        if (context.cancellationRequested) {
          return {
            status: PROCESSING_RESULT.cancelled,
            notifications: []
          };
        }

        const reasons = notificationUtils.determineNotificationReasonsForRoomMessageCreatedEvent({
          event,
          room,
          notifiedUser: user
        });

        if (reasons.length) {
          createdNotifications.push(createNotificationForEvent({ event, user, reasons }));
        }
      }

      return {
        status: PROCESSING_RESULT.succeeded,
        notifications: createdNotifications
      };
    } finally {
      await userIterator.close();
    }
  }

  async _processDocumentInputCreatedEvent(
    event: EventOfType<typeof EVENT_TYPE.documentInputCreated>,
    context: JobContext
  ) {
    const userIterator = this.userStore.getActiveUsersIterator();

    try {
      const { documentInputId, documentId, roomId } = event.params;
      const documentInput = await this.documentInputStore.getDocumentInputById(documentInputId);
      const document = await this.documentStore.getDocumentById(documentId);
      const room = await this.roomStore.getRoomById(roomId!);

      const createdNotifications: DbNotification[] = [];
      for await (const user of userIterator) {
        if (context.cancellationRequested) {
          return {
            status: PROCESSING_RESULT.cancelled,
            notifications: []
          };
        }

        const reasons = notificationUtils.determineNotificationReasonsForDocumentInputCreatedEvent({
          event,
          documentInput,
          document,
          room,
          notifiedUser: user
        });

        if (reasons.length) {
          createdNotifications.push(createNotificationForEvent({ event, user, reasons }));
        }
      }

      return {
        status: PROCESSING_RESULT.succeeded,
        notifications: createdNotifications
      };
    } finally {
      await userIterator.close();
    }
  }

  async _processDocumentInputCommentCreatedEvent(
    event: EventOfType<typeof EVENT_TYPE.documentInputCommentCreated>,
    context: JobContext
  ) {
    const userIterator = this.userStore.getActiveUsersIterator();

    try {
      const { documentInputId, documentId, roomId } = event.params;
      const documentInput = await this.documentInputStore.getDocumentInputById(documentInputId);
      const document = await this.documentStore.getDocumentById(documentId);
      const room = await this.roomStore.getRoomById(roomId!);

      const createdNotifications: DbNotification[] = [];
      for await (const user of userIterator) {
        if (context.cancellationRequested) {
          return {
            status: PROCESSING_RESULT.cancelled,
            notifications: []
          };
        }

        const reasons = notificationUtils.determineNotificationReasonsForDocumentInputCommentCreatedEvent({
          event,
          documentInput,
          document,
          room,
          notifiedUser: user
        });

        if (reasons.length) {
          createdNotifications.push(createNotificationForEvent({ event, user, reasons }));
        }
      }

      return {
        status: PROCESSING_RESULT.succeeded,
        notifications: createdNotifications
      };
    } finally {
      await userIterator.close();
    }
  }

  async _processEvent(eventId: string, context: JobContext) {
    let lock: DbLock | null | undefined;
    try {
      lock = await this.lockStore.takeEventLock(eventId);
    } catch {
      logger.debug(`Failed to take lock for event ${eventId}, will return`);
      return;
    }

    try {
      const event = (await this.eventStore.getEventById(eventId))!;
      if (event.processedOn) {
        return;
      }

      logger.debug(`Processing event '${eventId}'`);

      let processingResult: ProcessingResult;
      try {
        switch (event.type) {
          case EVENT_TYPE.documentRevisionCreated:
            processingResult = await this._processDocumentRevisionCreatedEvent(event, context);
            break;
          case EVENT_TYPE.documentCommentCreated:
            processingResult = await this._processDocumentCommentCreatedEvent(event, context);
            break;
          case EVENT_TYPE.roomMessageCreated:
            processingResult = await this._processRoomMessageCreatedEvent(event, context);
            break;
          case EVENT_TYPE.documentInputCreated:
            processingResult = await this._processDocumentInputCreatedEvent(event, context);
            break;
          case EVENT_TYPE.documentInputCommentCreated:
            processingResult = await this._processDocumentInputCommentCreatedEvent(event, context);
            break;
          default:
            throw new Error(`Event type ${(event as DbEvent).type} is unknown`);
        }
      } catch (err) {
        event.processingErrors.push(serializeError(err));
        processingResult = {
          status: PROCESSING_RESULT.failed,
          notifications: []
        };
      }

      const hasSuccessfullyFinished = processingResult.status === PROCESSING_RESULT.succeeded;
      const hasReachedMaxAttempts = event.processingErrors.length >= MAX_PROCESSING_ATTEMPTS;
      const shouldBeConsideredProcessed = hasSuccessfullyFinished || hasReachedMaxAttempts;
      event.processedOn = shouldBeConsideredProcessed ? new Date() : null;

      await this.transactionRunner.run(async session => {
        await this.eventStore.updateEvent(event, { session });
        if (processingResult.notifications.length) {
          await this.notificationStore.insertNotifications(processingResult.notifications, { session });
        }
      });
    } finally {
      await this.lockStore.releaseLock(lock!);
    }
  }

  async processNextEvent(context: JobContext) {
    let eventId;

    try {
      eventId = await this.eventStore.getOldestUnprocessedEventId();
      if (!eventId) {
        logger.debug('No event to process, will return');
        return false;
      }

      if (!context.cancellationRequested) {
        await this._processEvent(eventId, context);
      }

      return true;
    } catch (error) {
      logger.error(`Error processing event '${eventId}': `, error);
      return false;
    }
  }
}

export default EventService;
