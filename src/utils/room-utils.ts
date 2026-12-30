// Rooms from the database and, on the client, from the page data
export type RoomWithMembers = {
  ownedBy: string;
  isCollaborative?: boolean;
  members: { userId: string }[];
};

type RoomAndUserId = {
  room: RoomWithMembers;
  userId?: string;
};

export const isRoomOwner = ({ room, userId }: { room: Pick<RoomWithMembers, 'ownedBy'>; userId?: string }) => {
  return room.ownedBy === userId;
};

const isInvitedRoomMember = ({ room, userId }: RoomAndUserId) => {
  return room.members.some(m => m.userId === userId);
};

export const isRoomOwnerOrInvitedMember = ({ room, userId }: RoomAndUserId) => {
  return isRoomOwner({ room, userId }) || isInvitedRoomMember({ room, userId });
};

export const isRoomOwnerOrInvitedCollaborator = ({ room, userId }: RoomAndUserId) => {
  const isOwner = isRoomOwner({ room, userId });
  const isCollaborator = !!room.isCollaborative && isInvitedRoomMember({ room, userId });
  return isOwner || isCollaborator;
};

export const isRoomInvitedCollaborator = ({ room, userId }: RoomAndUserId) => {
  const isOwner = isRoomOwner({ room, userId });
  const isCollaborator = !!room.isCollaborative && isInvitedRoomMember({ room, userId });
  return !isOwner && isCollaborator;
};
