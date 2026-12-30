import type { ReactNode } from 'react';
import type { CurrentUser } from '../ui/client-types.ts';
import React, { useContext, useEffect, useMemo, useState } from 'react';

type UserContextValue = {
  // null if nobody is logged in
  user: CurrentUser | null;
  setUser: (user: CurrentUser | null) => void;
};

const UserContext = React.createContext<UserContextValue | null>(null);

export function useUser() {
  const { user } = useContext(UserContext)!;
  return user;
}

export function useSetUser() {
  const { setUser } = useContext(UserContext)!;
  return setUser;
}

type UserProviderProps = {
  children?: ReactNode | null;
  value?: CurrentUser | null;
};

export function UserProvider({ value = null, children = null }: UserProviderProps) {
  const [user, setUser] = useState<CurrentUser | null>(value);
  useEffect(() => setUser(value), [value]);
  const contextValue = useMemo(() => ({ user, setUser }), [user]);
  return <UserContext.Provider value={contextValue}>{children}</UserContext.Provider>;
}
