import { createContext } from 'react';
import type {
  ApplicationSettings,
  Deck,
  Flashcard,
  StudySession,
} from '../domain/entities';
import type { AppState } from './app-state';
import type { LeitnerBox } from '../domain/types';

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
  getUnfinishedSession(): StudySession | undefined;
  startOrResumeSession(
    deckId: string,
    now: Date,
    mode?: 'normal' | 'timed',
  ):
    | { type: 'started'; session: StudySession; cards: Flashcard[] }
    | { type: 'no-due-cards'; nearestReviewDate: Date | null };
  answerSessionCard(
    cardId: string,
    known: boolean,
    now: Date,
    testingMode: boolean,
    intervals: Record<LeitnerBox, number>,
    timedOut?: boolean,
  ):
    | { updatedCard: Flashcard; session: StudySession; cardChangedBox: boolean }
    | null;
  finishSession(now: Date): StudySession | null;
  replaceAll(next: {
    decks: Deck[];
    flashcards: Flashcard[];
    studySessions: StudySession[];
    settings: ApplicationSettings;
  }): void;
}

export const AppStateContext = createContext<AppStateContextValue | undefined>(undefined);
