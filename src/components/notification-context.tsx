import type { Dispatch, ReactNode, SetStateAction } from 'react';
import React, { useContext, useEffect, useMemo, useState } from 'react';

type NotificationContextValue = {
  notificationsCount: number;
  setNotificationsCount: Dispatch<SetStateAction<number>>;
};

const NotificationContext = React.createContext<NotificationContextValue | null>(null);

export function useNotificationsCount() {
  const { notificationsCount } = useContext(NotificationContext)!;
  return notificationsCount;
}

export function useSetNotificationsCount() {
  const { setNotificationsCount } = useContext(NotificationContext)!;
  return setNotificationsCount;
}

type NotificationProviderProps = {
  children?: ReactNode | null;
  value?: number;
};

export function NotificationProvider({ value = 0, children = null }: NotificationProviderProps) {
  const [notificationsCount, setNotificationsCount] = useState(value);
  useEffect(() => setNotificationsCount(value), [value]);
  const contextValue = useMemo(() => ({ notificationsCount, setNotificationsCount }), [notificationsCount]);
  return <NotificationContext.Provider value={contextValue}>{children}</NotificationContext.Provider>;
}
