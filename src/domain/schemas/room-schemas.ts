import * as z from 'zod';
import { ROOM_USER_ROLE } from '../constants.ts';
import { maxRoomShortDescriptionLength } from '../validation-constants.ts';
import { emailSchema, idOrKeySchema, slugSchema } from './shared-schemas.ts';

export const getSingleRoomMediaOverviewParamsSchema = z.strictObject({
  roomId: idOrKeySchema
});

export const postRoomMediaParamsSchema = z.strictObject({
  roomId: idOrKeySchema
});

export const deleteRoomMediaParamsSchema = z.strictObject({
  roomId: idOrKeySchema,
  roomMediaItemId: idOrKeySchema
});

export const getRoomMembershipConfirmationParamsSchema = z.strictObject({
  token: idOrKeySchema
});

export const getRoomsQuerySchema = z.strictObject({
  userRole: z.enum(ROOM_USER_ROLE)
});

export const postRoomBodySchema = z.strictObject({
  name: z.string().min(1),
  slug: slugSchema,
  isCollaborative: z.boolean(),
  shortDescription: z.string()
});

export const postRoomInvitationsBodySchema = z.strictObject({
  roomId: idOrKeySchema,
  emails: z.array(emailSchema).min(1)
});

export const postRoomInvitationConfirmBodySchema = z.strictObject({
  token: idOrKeySchema
});

export const postRoomMessageBodySchema = z.strictObject({
  text: z.string().min(1),
  emailNotification: z.boolean()
});

export const deleteRoomMessageParamsSchema = z.strictObject({
  roomId: idOrKeySchema,
  messageKey: idOrKeySchema
});

export const getRoomWithSlugParamsSchema = z.looseObject({
  roomId: idOrKeySchema
});

export const getRoomParamsSchema = z.strictObject({
  roomId: idOrKeySchema
});

export const patchRoomParamsSchema = z.strictObject({
  roomId: idOrKeySchema
});

export const patchRoomMetadataBodySchema = z.strictObject({
  name: z.string().min(1),
  slug: slugSchema,
  isCollaborative: z.boolean(),
  shortDescription: z.string().optional()
});

export const patchRoomContentBodySchema = z.strictObject({
  overview: z.string()
});

export const patchRoomDocumentsBodySchema = z.strictObject({
  documentIds: z.array(idOrKeySchema)
});

export const deleteRoomsOwnedByUserQuerySchema = z.strictObject({
  userId: idOrKeySchema
});

export const deleteRoomParamsSchema = z.strictObject({
  roomId: idOrKeySchema
});

export const deleteRoomMemberParamsSchema = z.strictObject({
  roomId: idOrKeySchema,
  memberUserId: idOrKeySchema
});

export const deleteRoomInvitationParamsSchema = z.strictObject({
  invitationId: idOrKeySchema
});

export const getAuthorizeResourcesAccessParamsSchema = z.strictObject({
  roomId: idOrKeySchema
});

export const roomMemberDBSchema = z.strictObject({
  userId: idOrKeySchema,
  joinedOn: z.date()
});

export const roomMessageDBSchema = z.strictObject({
  key: idOrKeySchema,
  createdOn: z.date(),
  text: z.string().min(1),
  emailNotification: z.boolean()
});

const roomMetadataDBProps = {
  name: z.string().min(1),
  slug: slugSchema,
  updatedOn: z.date(),
  isCollaborative: z.boolean(),
  shortDescription: z.string().max(maxRoomShortDescriptionLength)
};

const roomContentDBProps = {
  overview: z.string(),
  cdnResources: z.array(z.string().min(1)),
  updatedOn: z.date()
};

const roomMembersDBProps = {
  members: z.array(roomMemberDBSchema)
};

const roomMessagesDBProps = {
  messages: z.array(roomMessageDBSchema)
};

const roomDocumentsDBProps = {
  documents: z.array(idOrKeySchema)
};

export const roomMetadataDBSchema = z.strictObject(roomMetadataDBProps);

export const roomContentDBSchema = z.strictObject(roomContentDBProps);

export const roomMembersDBSchema = z.strictObject(roomMembersDBProps);

export const roomMessagesDBSchema = z.strictObject(roomMessagesDBProps);

export const roomDocumentsDBSchema = z.array(idOrKeySchema);

export const roomDBSchema = z.strictObject({
  ...roomMetadataDBProps,
  ...roomContentDBProps,
  ...roomMembersDBProps,
  ...roomMessagesDBProps,
  ...roomDocumentsDBProps,
  _id: idOrKeySchema,
  ownedBy: idOrKeySchema,
  createdBy: idOrKeySchema,
  createdOn: z.date()
});

export const roomInvitationDBSchema = z.strictObject({
  _id: idOrKeySchema,
  roomId: idOrKeySchema,
  email: z.string().min(1),
  sentOn: z.date(),
  token: idOrKeySchema,
  expiresOn: z.date()
});

export type DbRoom = z.infer<typeof roomDBSchema>;
export type DbRoomMember = z.infer<typeof roomMemberDBSchema>;
export type DbRoomMessage = z.infer<typeof roomMessageDBSchema>;
export type DbRoomMetadata = z.infer<typeof roomMetadataDBSchema>;
export type DbRoomContent = z.infer<typeof roomContentDBSchema>;
export type DbRoomInvitation = z.infer<typeof roomInvitationDBSchema>;
