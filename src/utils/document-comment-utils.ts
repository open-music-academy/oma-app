import { firstBy } from 'thenby';
import type { DbUser } from '../domain/schemas/user-schemas.ts';
import type { DbDocument } from '../domain/schemas/document-schemas.ts';
import permissions, { hasUserPermission } from '../domain/permissions.ts';
import { isRoomOwner, isRoomOwnerOrInvitedMember, type RoomWithMembers } from './room-utils.ts';

export function groupDocumentCommentsByTopic<T extends { topic: string; createdOn: string | Date }>(comments: T[]) {
  const commentsSortedAsc = [...comments].sort(firstBy(comment => comment.createdOn, 'asc'));
  const topicsSortedDesc = [...new Set(commentsSortedAsc.map(comment => comment.topic))].reverse();

  const commentGroups = topicsSortedDesc.reduce<Record<string, T[]>>((accu, topic) => {
    accu[topic] = commentsSortedAsc.filter(comment => comment.topic === topic);
    return accu;
  }, {});

  return commentGroups;
}

export function checkPermissionsOnDocumentCommentCreation({
  document,
  room,
  user
}: {
  document: Pick<DbDocument, 'roomContext'>;
  room: RoomWithMembers | null;
  user: Pick<DbUser, '_id' | 'role'>;
}) {
  if (!hasUserPermission(user, permissions.CREATE_CONTENT)) {
    throw new Error('User is not allowed to create comments');
  }

  if (room) {
    const userIsRoomOwner = isRoomOwner({ room, userId: user._id });
    const userIsRoomOwnerOrInvitedMember = isRoomOwnerOrInvitedMember({ room, userId: user?._id });

    if (document.roomContext!.draft && !userIsRoomOwner) {
      throw new Error('Only room owners can create a comment for a draft document');
    }

    if (!userIsRoomOwnerOrInvitedMember) {
      throw new Error('Only room owners or members can create a comment for a room document');
    }
  }
}
