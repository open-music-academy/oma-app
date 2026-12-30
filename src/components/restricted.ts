import type { ReactNode } from 'react';
import { useUser } from './user-context.tsx';
import { type Permission, hasUserPermission } from '../domain/permissions.ts';

type RestrictedProps = {
  children?: ReactNode | null;
  to: Permission | Permission[];
};

function Restricted({ to, children = null }: RestrictedProps) {
  const user = useUser();

  if (!to) {
    return children;
  }

  const permissionsToCheck = Array.isArray(to) ? to : [to];
  const allPermissionsGranted = permissionsToCheck.every(perm => hasUserPermission(user, perm));
  return allPermissionsGranted ? children : null;
}

export default Restricted;
