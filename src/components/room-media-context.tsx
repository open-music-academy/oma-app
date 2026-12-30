import type { Dispatch, ReactNode, SetStateAction } from 'react';
import type { RoomMediaContext } from '../ui/client-types.ts';
import React, { useContext, useEffect, useMemo, useState } from 'react';

type RoomMediaContextValue = {
  roomMediaContext: RoomMediaContext | null;
  setRoomMediaContext: Dispatch<SetStateAction<RoomMediaContext | null>>;
};

const RoomMediaContextContext = React.createContext<RoomMediaContextValue | null>(null);

export function useRoomMediaContext() {
  const context = useContext(RoomMediaContextContext);
  return context?.roomMediaContext;
}

export function useSetRoomMediaContext() {
  const context = useContext(RoomMediaContextContext);
  return context?.setRoomMediaContext;
}

type RoomMediaContextProviderProps = {
  children?: ReactNode | null;
  context?: RoomMediaContext | null;
};

export function RoomMediaContextProvider({ context = null, children = null }: RoomMediaContextProviderProps) {
  const [roomMediaContext, setRoomMediaContext] = useState<RoomMediaContext | null>(context);
  useEffect(() => setRoomMediaContext(context), [context]);
  const memoizedValue = useMemo(() => ({ roomMediaContext, setRoomMediaContext }), [roomMediaContext]);
  return <RoomMediaContextContext.Provider value={memoizedValue}>{children}</RoomMediaContextContext.Provider>;
}
