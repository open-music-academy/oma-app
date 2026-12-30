import { ROLE, type Role } from './constants.ts';

const BROWSE_USERS = 'browse-users';
const MANAGE_USERS = 'manage-users';
const MANAGE_SETUP = 'manage-setup';
const CREATE_CONTENT = 'create-content';
const BROWSE_STORAGE = 'browse-storage';
const VIEW_STATISTICS = 'view-statistics';
const BATCH_PROCESS_DATA = 'batch-process-data';
const MANAGE_PUBLIC_CONTENT = 'manage-public-content';
const DELETE_PUBLIC_CONTENT = 'delete-public-content';
const MANAGE_ASSIGNED_EDITORS = 'manage-assigned-editors';
const MANAGE_PROTECTED_CONTENT = 'manage-protected-content';
const PROTECT_OWN_PUBLIC_CONTENT = 'protect-own-public-content';
const DELETE_OWN_PRIVATE_CONTENT = 'delete-own-private-content';
const DELETE_ANY_PRIVATE_CONTENT = 'delete-any-private-content';
const UPLOAD_WITHOUT_RESTRICTION = 'upload-without-restriction';
const MANAGE_DELETED_PUBLIC_CONTENT = 'manage-deleted-public-content';

const userPermissions: Permission[] = [CREATE_CONTENT, BROWSE_STORAGE, DELETE_OWN_PRIVATE_CONTENT];

const accreditedAuthorPermissions: Permission[] = [...userPermissions, PROTECT_OWN_PUBLIC_CONTENT];

const editorPermissions: Permission[] = [
  ...new Set<Permission>([...userPermissions, ...accreditedAuthorPermissions, MANAGE_PUBLIC_CONTENT])
];

const maintainerPermissions: Permission[] = [
  ...new Set<Permission>([
    ...userPermissions,
    ...accreditedAuthorPermissions,
    ...editorPermissions,
    BROWSE_USERS,
    VIEW_STATISTICS,
    DELETE_PUBLIC_CONTENT,
    MANAGE_ASSIGNED_EDITORS,
    MANAGE_PROTECTED_CONTENT,
    UPLOAD_WITHOUT_RESTRICTION,
    MANAGE_DELETED_PUBLIC_CONTENT
  ])
];

const adminPermissions: Permission[] = [
  ...new Set<Permission>([
    ...userPermissions,
    ...accreditedAuthorPermissions,
    ...editorPermissions,
    ...maintainerPermissions,
    MANAGE_USERS,
    MANAGE_SETUP,
    BATCH_PROCESS_DATA,
    DELETE_ANY_PRIVATE_CONTENT
  ])
];

const permissionsPerRole: Record<Role, Permission[]> = {
  [ROLE.user]: userPermissions,
  [ROLE.accreditedAuthor]: accreditedAuthorPermissions,
  [ROLE.editor]: editorPermissions,
  [ROLE.maintainer]: maintainerPermissions,
  [ROLE.admin]: adminPermissions
};

// Users can come from the page data or the request, so the role can be missing or unknown
type UserWithRole = { _id?: string; role?: string } | null | undefined;

function getPermissionsOfRole(user: UserWithRole): Permission[] | undefined {
  return permissionsPerRole[user?.role as Role];
}

export function hasUserPermission(user: UserWithRole, permission: Permission) {
  return getPermissionsOfRole(user)?.includes(permission) ?? false;
}

export function getUserPermissions(user: UserWithRole) {
  return getPermissionsOfRole(user) || [];
}

const permissions = {
  BROWSE_USERS,
  MANAGE_USERS,
  MANAGE_SETUP,
  CREATE_CONTENT,
  BROWSE_STORAGE,
  VIEW_STATISTICS,
  BATCH_PROCESS_DATA,
  MANAGE_PUBLIC_CONTENT,
  DELETE_PUBLIC_CONTENT,
  MANAGE_ASSIGNED_EDITORS,
  MANAGE_PROTECTED_CONTENT,
  PROTECT_OWN_PUBLIC_CONTENT,
  DELETE_OWN_PRIVATE_CONTENT,
  DELETE_ANY_PRIVATE_CONTENT,
  UPLOAD_WITHOUT_RESTRICTION,
  MANAGE_DELETED_PUBLIC_CONTENT
} as const;

export type Permission = (typeof permissions)[keyof typeof permissions];

export default permissions;
