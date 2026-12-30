import type { Settings } from '../ui/client-types.ts';
import React, { useContext } from 'react';

const settingsContext = React.createContext<Settings | null>(null);

export const SettingsProvider = settingsContext.Provider;

export function useSettings() {
  return useContext(settingsContext)!;
}
