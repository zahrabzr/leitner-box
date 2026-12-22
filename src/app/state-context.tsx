import { useEffect, useState, type ReactNode } from 'react';
import type { ApplicationSettings, Deck, Flashcard, StudySession } from '../domain/entities';
import type { AppState } from './app-state';
import { AppStateContext, type AppStateContextValue } from './app-context';
import { LocalStorageRepository } from '../infrastructure/storage/local-storage-repository';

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
  };

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}
