import { createContext } from 'react';
import type { ApplicationSettings, Deck, Flashcard, StudySession } from '../domain/entities';
import type { AppState } from './app-state';

export interface AppStateContextValue {
  state: AppState;
  addDeck(deck: Deck): void;
  updateDeck(deck: Deck): void;
  deleteDeck(id: string): void;
  addFlashcard(flashcard: Flashcard): void;
  updateFlashcard(flashcard: Flashcard): void;
  deleteFlashcard(id: string): void;
  addStudySession(session: StudySession): void;
  updateStudySession(session: StudySession): void;
  updateSettings(settings: Partial<ApplicationSettings>): void;
}

export const AppStateContext = createContext<AppStateContextValue | undefined>(undefined);
