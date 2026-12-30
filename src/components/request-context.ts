import type { ClientRequest } from '../ui/client-types.ts';
import React, { useContext } from 'react';

const requestContext = React.createContext<ClientRequest | null>(null);

export const RequestProvider = requestContext.Provider;

export function useRequest() {
  return useContext(requestContext)!;
}
