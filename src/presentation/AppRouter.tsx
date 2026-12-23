import { useState } from 'react';
import type { Deck } from '../domain/entities/deck';
import { DecksPage } from './pages/DecksPage.tsx';
import { FlashcardsPage } from './pages/FlashcardsPage.tsx';
import { AllCardsPage } from './pages/AllCardsPage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';
import { StudySessionPage } from './pages/StudySessionPage.tsx';
import { Nav } from './components/Nav.tsx';
import { useAppState } from '../app/use-app-state';

type View = 'decks' | 'flashcards' | 'study-session' | 'settings' | 'all-cards';

export function AppRouter() {
  const { state, startOrResumeSession, finishSession } = useAppState();
  const [view, setView] = useState<View>('decks');
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null);

  const decks = state.decks;
  const selectedDeck = selectedDeckId
    ? decks.find((d: Deck) => d.id === selectedDeckId)
    : undefined;

  function handleDeckSelect(deckId: string): void {
    setSelectedDeckId(deckId);
    setView('flashcards');
  }

  function handleStudySession(deckId: string, mode: 'normal' | 'timed' = 'normal'): void {
    setSelectedDeckId(deckId);
    startOrResumeSession(deckId, new Date(), mode);
    setView('study-session');
  }

  function handleSettings(): void {
    setView('settings');
    setSelectedDeckId(null);
  }

  function handleAllCards(): void {
    setView('all-cards');
    setSelectedDeckId(null);
  }

  function handleBack(): void {
    setView('decks');
    setSelectedDeckId(null);
  }

  function handleSessionComplete(): void {
    finishSession(new Date());
    setView('decks');
    setSelectedDeckId(null);
  }

  return (
    <div className="app">
      <Nav
        currentView={view}
        deckName={selectedDeck?.name}
        onDecks={handleBack}
        onBack={handleBack}
        onSettings={handleSettings}
        onAllCards={handleAllCards}
      />
      <main className="page">
        {view === 'decks' ? (
          <DecksPage onDeckSelect={handleDeckSelect} onStudy={handleStudySession} />
        ) : view === 'flashcards' ? (
          selectedDeck ? (
            <FlashcardsPage
              deckId={selectedDeck.id}
              deckName={selectedDeck.name}
              onBack={handleBack}
            />
          ) : (
            <DecksPage onDeckSelect={handleDeckSelect} onStudy={handleStudySession} />
          )
        ) : view === 'settings' ? (
          <SettingsPage onBack={handleBack} />
        ) : view === 'all-cards' ? (
          <AllCardsPage onBack={handleBack} onDeckSelect={handleDeckSelect} />
        ) : (
          selectedDeck ? (
            <StudySessionPage
              deckId={selectedDeck.id}
              deckName={selectedDeck.name}
              onBack={handleBack}
              onComplete={handleSessionComplete}
            />
          ) : (
            <DecksPage onDeckSelect={handleDeckSelect} onStudy={handleStudySession} />
          )
        )}
      </main>
    </div>
  );
}
