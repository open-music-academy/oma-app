import type { DbRoom } from '../domain/schemas/room-schemas.ts';
import type { Container } from '../common/di.ts';
import type { DbUser } from '../domain/schemas/user-schemas.ts';
import RoomStore from './room-store.ts';
import uniqueId from '../utils/unique-id.ts';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  destroyTestEnvironment,
  setupTestEnvironment,
  pruneTestEnvironment,
  createTestUser,
  createTestRoom
} from '../test-helper.ts';

describe('room-store', () => {
  let sut: RoomStore;
  let myUser: DbUser;
  let container: Container;
  let otherUser: DbUser;
  let onlyJoiningUser: DbUser;

  beforeAll(async () => {
    container = await setupTestEnvironment();
    sut = container.get(RoomStore);
  });

  afterAll(async () => {
    await destroyTestEnvironment(container);
  });

  beforeEach(async () => {
    myUser = await createTestUser(container, { email: 'i@myself.com', displayName: 'Me' });
    otherUser = await createTestUser(container, { email: 'goofy@ducktown.com', displayName: 'Goofy' });
    onlyJoiningUser = await createTestUser(container, { email: 'dagobert@ducktown.com', displayName: 'Dagobert' });
  });

  afterEach(async () => {
    await pruneTestEnvironment(container);
  });

  describe('getRoomsOwnedOrJoinedByUser', () => {
    let result: Awaited<ReturnType<RoomStore['getRoomsOwnedOrJoinedByUser']>>;

    beforeEach(async () => {
      const rooms = [
        {
          name: 'Room 1',
          ownedBy: myUser._id
        },
        {
          name: 'Room 2',
          ownedBy: otherUser._id,
          members: [{ userId: myUser._id, joinedOn: new Date() }]
        },
        {
          name: 'Room 3',
          ownedBy: otherUser._id,
          members: []
        },
        {
          name: 'Room 4',
          ownedBy: otherUser._id,
          members: [{ userId: onlyJoiningUser._id, joinedOn: new Date() }]
        }
      ];
      await Promise.all(rooms.map(room => createTestRoom(container, room)));
    });

    describe('when called with a user that both owns rooms and has joined rooms', () => {
      beforeEach(async () => {
        result = await sut.getRoomsOwnedOrJoinedByUser(myUser._id);
      });

      it('should return all owned and joined rooms', () => {
        expect(result).toHaveLength(2);
        expect(result.map(room => room.name)).toEqual(expect.arrayContaining(['Room 1', 'Room 2']));
      });
    });

    describe('when called with a user that only owns rooms', () => {
      beforeEach(async () => {
        result = await sut.getRoomsOwnedOrJoinedByUser(otherUser._id);
      });

      it('should return all owned rooms', () => {
        expect(result).toHaveLength(3);
        expect(result.map(room => room.name)).toEqual(expect.arrayContaining(['Room 2', 'Room 3', 'Room 4']));
      });
    });

    describe('when called with a user that has only joined rooms', () => {
      beforeEach(async () => {
        result = await sut.getRoomsOwnedOrJoinedByUser(onlyJoiningUser._id);
      });

      it('should return all joined rooms', () => {
        expect(result.map(room => room.name)).toEqual(['Room 4']);
      });
    });
  });

  describe('getRoomByIdAndOwnerUserId', () => {
    let myRoom: DbRoom;
    let otherRoom: DbRoom;

    beforeEach(async () => {
      [myRoom, otherRoom] = await Promise.all([
        createTestRoom(container, { name: 'my room', ownedBy: myUser._id }),
        createTestRoom(container, { name: 'not my room', ownedBy: otherUser._id })
      ]);
    });

    it('should find rooms owned by the specified user ID', async () => {
      const room = await sut.getRoomByIdAndOwnerUserId({ roomId: myRoom._id, ownerUserId: myUser._id });
      expect(room!.name).toBe('my room');
    });

    it('should not find rooms owned by other users', async () => {
      const room = await sut.getRoomByIdAndOwnerUserId({ roomId: otherRoom._id, ownerUserId: myUser._id });
      expect(room).toBeNull();
    });
  });

  describe('deleteRoomsMemberById', () => {
    let ownedRoom: Awaited<ReturnType<RoomStore['getRoomById']>>;
    let memberOfRoom: Awaited<ReturnType<RoomStore['getRoomById']>>;

    beforeEach(async () => {
      const roomId1 = uniqueId.create();
      const roomId2 = uniqueId.create();

      await Promise.all([
        createTestRoom(container, {
          _id: roomId1,
          name: 'owned room',
          ownedBy: myUser._id,
          members: [
            {
              userId: otherUser._id,
              joinedOn: new Date()
            },
            {
              userId: uniqueId.create(),
              joinedOn: new Date()
            }
          ]
        }),
        createTestRoom(container, {
          _id: roomId2,
          name: 'member of room',
          ownedBy: otherUser._id,
          members: [
            {
              userId: myUser._id,
              joinedOn: new Date()
            },
            {
              userId: uniqueId.create(),
              joinedOn: new Date()
            }
          ]
        })
      ]);

      await sut.deleteRoomsMemberById(myUser._id);
      ownedRoom = await sut.getRoomById(roomId1);
      memberOfRoom = await sut.getRoomById(roomId2);
    });

    it('should not change the members of the owned room', () => {
      expect(ownedRoom!.members).toHaveLength(2);
    });

    it('should remove the user from the room he is a member of', () => {
      expect(memberOfRoom!.members).toHaveLength(1);
      expect(memberOfRoom!.members[0].userId).not.toEqual(myUser._id);
    });
  });
});
