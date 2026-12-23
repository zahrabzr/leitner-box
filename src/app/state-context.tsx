import { useEffect, useState, type ReactNode } from 'react';
import type {
  ApplicationSettings,
  Deck,
  Flashcard,
  StudySession,
} from '../domain/entities';
import type { LeitnerBox } from '../domain/types';
import type { AppState } from './app-state';
import { AppStateContext, type AppStateContextValue } from './app-context';
import { LocalStorageRepository } from '../infrastructure/storage/local-storage-repository';
import {
  answerCard as domainAnswerCard,
  completeSession,
  createSession,
  getDueCards,
  getNearestReviewDate,
  getUnfinishedSessionGlobally,
} from '../domain/services/session';

const repository = new LocalStorageRepository();

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => repository.loadAll());

  useEffect(() => {
    repository.saveAll(state);
  }, [state]);

  function addDeck(deck: Deck): void {
    setState(prev => ({ ...prev, decks: [...prev.decks, deck] }));
  }

  function updateDeck(deck: Deck): void {
    setState(prev => ({
      ...prev,
      decks: prev.decks.map(d => (d.id === deck.id ? deck : d)),
    }));
  }

  function deleteDeck(id: string): void {
    setState(prev => ({
      ...prev,
      decks: prev.decks.filter(d => d.id !== id),
      flashcards: prev.flashcards.filter(f => f.deckId !== id),
      studySessions: prev.studySessions.filter(
        s => !(s.deckId === id && s.status === 'in-progress'),
      ),
    }));
  }

  function addFlashcard(flashcard: Flashcard): void {
    setState(prev => ({ ...prev, flashcards: [...prev.flashcards, flashcard] }));
  }

  function updateFlashcard(flashcard: Flashcard): void {
    setState(prev => ({
      ...prev,
      flashcards: prev.flashcards.map(f => (f.id === flashcard.id ? flashcard : f)),
    }));
  }

  function deleteFlashcard(id: string): void {
    setState(prev => ({
      ...prev,
      flashcards: prev.flashcards.filter(f => f.id !== id),
    }));
  }

  function addStudySession(session: StudySession): void {
    setState(prev => ({ ...prev, studySessions: [...prev.studySessions, session] }));
  }

  function updateStudySession(session: StudySession): void {
    setState(prev => ({
      ...prev,
      studySessions: prev.studySessions.map(s => (s.id === session.id ? session : s)),
    }));
  }

  function updateSettings(settings: Partial<ApplicationSettings>): void {
    setState(prev => ({
      ...prev,
      settings: { ...prev.settings, ...settings },
    }));
  }

  function getUnfinishedSession(): StudySession | undefined {
    return getUnfinishedSessionGlobally(state.studySessions);
  }

  type StartSessionResult =
    | { type: 'started'; session: StudySession; cards: Flashcard[] }
    | { type: 'no-due-cards'; nearestReviewDate: Date | null };

  function startOrResumeSession(
    deckId: string,
    now: Date,
    mode: 'normal' | 'timed' = 'normal',
  ): StartSessionResult {
    const existing = getUnfinishedSession();
    if (existing) {
      const cardsById = Object.fromEntries(
        state.flashcards.map(card => [card.id, card]),
      );
      const unansweredCards = existing.cardIds
        .map(cardId => cardsById[cardId])
        .filter(
          (card): card is Flashcard =>
            !!card &&
            !existing.answers.some(a => a.cardId === card.id),
        );
      // Only resume if there are unanswered cards. A session where all
      // cards have been answered but was never marked completed must not
      // block starting a new session.
      if (unansweredCards.length > 0) {
        return { type: 'started', session: existing, cards: unansweredCards };
      }
    }

    const deckCards = state.flashcards.filter(f => f.deckId === deckId);
    const dueCards = getDueCards(deckCards, now);

    if (dueCards.length === 0) {
      const nearest = getNearestReviewDate(deckCards, now);
      return { type: 'no-due-cards', nearestReviewDate: nearest };
    }

    const session = createSession({
      deckId,
      cardIds: dueCards.map(c => c.id),
      now,
      mode,
    });
    addStudySession(session);
    return { type: 'started', session, cards: dueCards };
  }

  type AnswerCardResult =
    | { updatedCard: Flashcard; session: StudySession; cardChangedBox: boolean }
    | null;

  function answerSessionCard(
    cardId: string,
    known: boolean,
    now: Date,
    testingMode: boolean,
    intervals: Record<LeitnerBox, number>,
    timedOut = false,
  ): AnswerCardResult {
    const session = getUnfinishedSession();
    if (!session) return null;

    const card = state.flashcards.find(f => f.id === cardId);
    if (!card) return null;

    const { session: updatedSession, updatedCard, cardChangedBox } =
      domainAnswerCard({ session, card, known, now, testingMode, intervals, timedOut });

    updateFlashcard(updatedCard);
    updateStudySession(updatedSession);

    return { updatedCard, session: updatedSession, cardChangedBox };
  }

  function finishSession(now: Date): StudySession | null {
    const session = getUnfinishedSession();
    if (!session) return null;
    const completed = completeSession(session, now);
    updateStudySession(completed);
    return completed;
  }

  function replaceAll(next: {
    decks: Deck[];
    flashcards: Flashcard[];
    studySessions: StudySession[];
    settings: ApplicationSettings;
  }): void {
    setState({
      decks: next.decks,
      flashcards: next.flashcards,
      studySessions: next.studySessions,
      settings: next.settings,
    });
  }

  const value: AppStateContextValue = {
    state,
    addDeck,
    updateDeck,
    deleteDeck,
    addFlashcard,
    updateFlashcard,
    deleteFlashcard,
    addStudySession,
    updateStudySession,
    updateSettings,
    getUnfinishedSession,
    startOrResumeSession,
    answerSessionCard,
    finishSession,
    replaceAll,
  };

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}
