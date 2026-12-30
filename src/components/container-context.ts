import type { Container, ServiceClass } from '../common/di.ts';
import React, { useContext } from 'react';

const containerContext = React.createContext<Container | null>(null);

export const ContainerProvider = containerContext.Provider;

export function useService<T>(dependecy: ServiceClass<T>): T {
  const container = useContext(containerContext);
  return container!.get(dependecy);
}
