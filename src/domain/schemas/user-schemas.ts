import * as z from 'zod';
import { idOrKeySchema, lowerCaseStringSchema } from './shared-schemas.ts';
import { FAVORITE_TYPE, ROLE, EMAIL_NOTIFICATION_FREQUENCY } from '../constants.ts';
import {
  minUserPasswordLength,
  minUserDisplayNameLength,
  passwordValidationPattern,
  maxUserDisplayNameLength,
  maxUserShortDescriptionLength,
  maxUserOrganizationLength
} from '../validation-constants.ts';

const emailSchema = lowerCaseStringSchema;
const passwordSchema = z.string().regex(passwordValidationPattern).min(minUserPasswordLength);
const displayNameSchema = z.string().min(minUserDisplayNameLength).max(maxUserDisplayNameLength);

export const getUsersBySearchQuerySchema = z.strictObject({
  query: z.string().min(1)
});

export const postUserRegistrationRequestBodySchema = z.strictObject({
  email: emailSchema,
  password: passwordSchema,
  displayName: displayNameSchema
});

export const postUserRegistrationCompletionBodySchema = z.strictObject({
  userId: idOrKeySchema,
  verificationCode: z.string().min(1)
});

export const postUserAccountBodySchema = z.strictObject({
  email: emailSchema
});

export const postUserProfileBodySchema = z.strictObject({
  displayName: displayNameSchema,
  organization: z.string(),
  profileOverview: z.string(),
  shortDescription: z.string().max(maxUserShortDescriptionLength).optional()
});

export const postUserNotificationSettingsBodySchema = z.strictObject({
  emailNotificationFrequency: z.enum(EMAIL_NOTIFICATION_FREQUENCY),
  allowContactRequestEmails: z.boolean()
});

export const postUserPasswordResetRequestBodySchema = z.strictObject({
  email: emailSchema,
  password: passwordSchema
});

export const postUserPasswordResetCompletionBodySchema = z.strictObject({
  passwordResetRequestId: idOrKeySchema,
  verificationCode: z.string().min(1)
});

export const postUserRoleBodySchema = z.strictObject({
  role: z.enum(ROLE)
});

export const postUserAccountLockedOnBodySchema = z.strictObject({
  accountLockedOn: z.string().min(1).nullable()
});

export const postUserStoragePlanBodySchema = z.strictObject({
  storagePlanId: idOrKeySchema.nullable()
});

export const userIdParamsSchema = z.strictObject({
  userId: idOrKeySchema
});

export const externalAccountIdParamsSchema = z.strictObject({
  externalAccountId: idOrKeySchema
});

export const favoriteBodySchema = z.strictObject({
  type: z.enum(FAVORITE_TYPE),
  id: idOrKeySchema
});

export const contactRequestBodySchema = z.strictObject({
  toUserId: idOrKeySchema,
  contactEmailAddress: z.string().min(1)
});

export const hiddenRoomsBodySchema = z.strictObject({
  roomId: idOrKeySchema
});

export const loginBodySchema = z.strictObject({
  email: z.string().min(1),
  password: z.string().min(1),
  connectExternalAccount: z.boolean()
});

const storageReminderDBSchema = z.strictObject({
  timestamp: z.date(),
  createdBy: idOrKeySchema
});

const storageDBSchema = z.strictObject({
  planId: z.string().min(1).nullable(),
  usedBytes: z.number(),
  reminders: z.array(storageReminderDBSchema)
});

export const favoriteDBSchema = z.strictObject({
  type: z.enum(FAVORITE_TYPE),
  id: idOrKeySchema,
  setOn: z.date()
});

export const userDBSchema = z.strictObject({
  _id: idOrKeySchema,
  email: lowerCaseStringSchema.nullable(),
  passwordHash: z.string().min(1).nullable(),
  displayName: z.string().min(1),
  organization: z.string().max(maxUserOrganizationLength),
  profileOverview: z.string(),
  shortDescription: z.string().max(maxUserShortDescriptionLength),
  role: z.enum(ROLE),
  expiresOn: z.date().nullable(),
  verificationCode: z.string().min(1).nullable(),
  storage: storageDBSchema,
  favorites: z.array(favoriteDBSchema),
  emailNotificationFrequency: z.enum(EMAIL_NOTIFICATION_FREQUENCY),
  allowContactRequestEmails: z.boolean(),
  accountLockedOn: z.date().nullable(),
  accountClosedOn: z.date().nullable(),
  lastLoggedInOn: z.date().nullable(),
  dashboardSettings: z
    .strictObject({
      rooms: z
        .strictObject({
          hiddenRooms: z.array(idOrKeySchema).optional()
        })
        .optional()
    })
    .optional(),
  cdnResources: z.array(z.string().min(1))
});

export type DbUser = z.infer<typeof userDBSchema>;
export type DbFavorite = z.infer<typeof favoriteDBSchema>;
