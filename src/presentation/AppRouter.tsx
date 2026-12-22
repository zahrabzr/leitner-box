import { useState } from 'react';
import type { Deck } from '../domain/entities/deck';
import { DecksPage } from './pages/DecksPage.tsx';
import { FlashcardsPage } from './pages/FlashcardsPage.tsx';
import { StudySessionPage } from './pages/StudySessionPage.tsx';
import { Nav } from './components/Nav.tsx';
import { useAppState } from '../app/use-app-state';

type View = 'decks' | 'flashcards' | 'study-session';

export function AppRouter() {
  const { state, startOrResumeSession } = useAppState();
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

  function handleStudySession(deckId: string): void {
    setSelectedDeckId(deckId);
    const result = startOrResumeSession(deckId, new Date());
    if (result.type === 'started') {
      setView('study-session');
    } else {
      setView('study-session');
    }
  }

  function handleBack(): void {
    setView('decks');
    setSelectedDeckId(null);
  }

  function handleSessionComplete(): void {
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
