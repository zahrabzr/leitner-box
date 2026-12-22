import { useContext } from 'react';
import type { AppStateContextValue } from './app-context';
import { AppStateContext } from './app-context';

export function useAppState(): AppStateContextValue {
  const context = useContext(AppStateContext);
  if (context === undefined) {
    throw new Error('useAppState must be used within an AppStateProvider');
  }
  return context;
}
