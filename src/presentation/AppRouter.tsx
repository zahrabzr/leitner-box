import { useState } from 'react';
import type { Deck } from '../domain/entities/deck';
import { DecksPage } from './pages/DecksPage.tsx';
import { FlashcardsPage } from './pages/FlashcardsPage.tsx';
import { Nav } from './components/Nav.tsx';
import { useAppState } from '../app/use-app-state';

type View = 'decks' | 'flashcards';

export function AppRouter() {
  const { state } = useAppState();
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

  function handleBack(): void {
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
          <DecksPage onDeckSelect={handleDeckSelect} />
        ) : (
          selectedDeck ? (
            <FlashcardsPage
              deckId={selectedDeck.id}
              deckName={selectedDeck.name}
              onBack={handleBack}
            />
          ) : (
            <DecksPage onDeckSelect={handleDeckSelect} />
          )
        )}
      </main>
    </div>
  );
}
