import type { SinonStub } from 'sinon';
import type { Stubbed } from '../test-types.ts';
import type { Container } from '../common/di.ts';
import type { DbRoom } from '../domain/schemas/room-schemas.ts';
import type { DbUser } from '../domain/schemas/user-schemas.ts';
import dayjs from 'dayjs';
import uniqueId from '../utils/unique-id.ts';
import Database from '../stores/database.ts';
import { assert, createSandbox } from 'sinon';
import EventService from './event-service.ts';
import LockStore from '../stores/lock-store.ts';
import EventStore from '../stores/event-store.ts';
import notificationUtils from '../utils/notification-utils.ts';
import { EVENT_TYPE, NOTIFICATION_REASON } from '../domain/constants.ts';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  destroyTestEnvironment,
  setupTestEnvironment,
  pruneTestEnvironment,
  createTestUser,
  createTestRoom
} from '../test-helper.ts';

describe('event-service', () => {
  let db: Database;
  let sut: EventService;
  let myRoom: DbRoom;
  let myUser: DbUser;
  let result: Awaited<ReturnType<EventService['processNextEvent']>>;
  let context: { cancellationRequested: boolean };
  let otherUser: DbUser;
  let container: Container;
  let lockStore: Stubbed<LockStore>;
  let eventStore: EventStore;

  const now = new Date();
  const sandbox = createSandbox();

  beforeAll(async () => {
    container = await setupTestEnvironment();

    lockStore = container.get(LockStore) as Stubbed<LockStore>;
    eventStore = container.get(EventStore);

    sut = container.get(EventService);
    db = container.get(Database);
  });

  afterAll(async () => {
    await destroyTestEnvironment(container);
  });

  beforeEach(async () => {
    sandbox.useFakeTimers({ now, toFake: ['Date'] });

    sandbox.stub(lockStore, 'takeEventLock');
    sandbox.stub(lockStore, 'releaseLock');
    sandbox.stub(notificationUtils, 'determineNotificationReasonsForRoomMessageCreatedEvent');

    myUser = await createTestUser(container, { email: 'i@myself.com', displayName: 'Me' });
    myRoom = await createTestRoom(container, { ownedBy: myUser._id, createdBy: myUser._id });
    otherUser = await createTestUser(container, { email: 'goofy@ducktown.com', displayName: 'Goofy' });
  });

  afterEach(async () => {
    sandbox.restore();
    await pruneTestEnvironment(container);
  });

  describe('processNextEvent', () => {
    let message: { key: string };
    const lock = { key: 'event' };

    describe('when there is no event to process', () => {
      beforeEach(async () => {
        context = { cancellationRequested: false };
        result = await sut.processNextEvent(context);
      });

      it('should not create any notification', async () => {
        const notification = await db.notifications.findOne({});
        expect(notification).toBe(null);
      });

      it('should return false', () => {
        expect(result).toEqual(false);
      });
    });

    describe('when there is an event to process but cancellationRequested is true', () => {
      beforeEach(async () => {
        context = { cancellationRequested: true };
        message = { key: uniqueId.create() };

        lockStore.takeEventLock.resolves(lock);
        lockStore.releaseLock.resolves();

        await eventStore.recordRoomMessageCreatedEvent({
          userId: myUser._id,
          roomId: myRoom._id,
          roomMessageKey: message.key
        });

        result = await sut.processNextEvent(context);
      });

      it('should not take a lock on the event', () => {
        assert.notCalled(lockStore.takeEventLock);
      });

      it('should not create any notification', async () => {
        const notification = await db.notifications.findOne({});
        expect(notification).toBe(null);
      });

      it('should return true', () => {
        expect(result).toEqual(true);
      });
    });

    describe('when there is a room message created event to process', () => {
      let event: Awaited<ReturnType<EventStore['recordRoomMessageCreatedEvent']>>;

      describe('and there no reasons to notify users', () => {
        beforeEach(async () => {
          context = { cancellationRequested: false };
          message = { key: uniqueId.create() };

          lockStore.takeEventLock.resolves(lock);
          lockStore.releaseLock.resolves();

          event = await eventStore.recordRoomMessageCreatedEvent({
            userId: myUser._id,
            roomId: myRoom._id,
            roomMessageKey: message.key
          });

          (notificationUtils.determineNotificationReasonsForRoomMessageCreatedEvent as SinonStub).returns([]);

          result = await sut.processNextEvent(context);
        });

        it('should take a lock on the event', () => {
          assert.calledWith(lockStore.takeEventLock, event._id);
        });

        it('should release the lock on the event', () => {
          assert.calledWith(lockStore.releaseLock, lock);
        });

        it('should not create any notification', async () => {
          const notification = await db.notifications.findOne({});
          expect(notification).toBe(null);
        });

        it('should return true', () => {
          expect(result).toEqual(true);
        });
      });

      describe('and there is a reason to notify a user', () => {
        beforeEach(async () => {
          context = { cancellationRequested: false };
          message = { key: uniqueId.create() };

          lockStore.takeEventLock.resolves(lock);
          lockStore.releaseLock.resolves();

          event = await eventStore.recordRoomMessageCreatedEvent({
            userId: myUser._id,
            roomId: myRoom._id,
            roomMessageKey: message.key
          });

          (notificationUtils.determineNotificationReasonsForRoomMessageCreatedEvent as SinonStub).returns([]);
          (notificationUtils.determineNotificationReasonsForRoomMessageCreatedEvent as SinonStub)
            .withArgs({ event, room: myRoom, notifiedUser: otherUser })
            .returns([NOTIFICATION_REASON.roomMembership]);

          result = await sut.processNextEvent(context);
        });

        it('should take a lock on the event', () => {
          assert.calledWith(lockStore.takeEventLock, event._id);
        });

        it('should release the lock on the event', () => {
          assert.calledWith(lockStore.releaseLock, lock);
        });

        it('should create a notification', async () => {
          const notification = await db.notifications.findOne({});
          // Not with setMonth: on 30 December it gives 2 March, the service the last day of February
          const expiresOn = dayjs(now).add(2, 'months').toDate();

          expect(notification).toStrictEqual({
            _id: expect.stringMatching(/\w+/),
            createdOn: now,
            eventId: event._id,
            eventParams: {
              roomId: myRoom._id,
              roomMessageKey: message.key,
              userId: myUser._id
            },
            eventType: EVENT_TYPE.roomMessageCreated,
            expiresOn,
            notifiedUserId: otherUser._id,
            reasons: [NOTIFICATION_REASON.roomMembership]
          });
        });

        it('should return true', () => {
          expect(result).toEqual(true);
        });
      });
    });
  });
});
