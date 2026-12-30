import type { PageName } from '../domain/page-name.ts';
import React, { useContext } from 'react';

const pageNameContext = React.createContext<PageName | null>(null);

export const PageNameProvider = pageNameContext.Provider;

export function usePageName() {
  return useContext(pageNameContext)!;
}
