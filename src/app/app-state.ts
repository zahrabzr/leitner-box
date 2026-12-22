import type {
  ApplicationSettings,
  Deck,
  Flashcard,
  StudySession,
} from '../domain/entities';
import { defaultIntervals } from '../domain/entities/application-settings';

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
    settings: { testingMode: false, intervals: defaultIntervals() },
  };
}
