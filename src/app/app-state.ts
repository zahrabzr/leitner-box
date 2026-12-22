import type { ApplicationSettings, Deck, Flashcard, StudySession } from '../domain/entities';

export interface AppState {
  decks: Deck[];
  flashcards: Flashcard[];
  studySessions: StudySession[];
  settings: ApplicationSettings;
}

export function initialAppState(): AppState {
  return {
    decks: [],
    flashcards: [],
    studySessions: [],
    settings: { testingMode: false },
  };
}
