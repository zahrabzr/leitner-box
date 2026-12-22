import { Button } from './Button.tsx';
import type { MouseEventHandler } from 'react';

interface NavProps {
  currentView: 'decks' | 'flashcards' | 'study-session' | 'settings';
  deckName?: string;
  onDecks: MouseEventHandler;
  onBack: MouseEventHandler;
  onSettings?: MouseEventHandler;
}

export function Nav({
  currentView,
  deckName,
  onDecks,
  onBack,
  onSettings,
}: NavProps) {
  return (
    <nav className="navbar" aria-label="Main navigation">
      <a
        href="#"
        className="navbar-brand"
        onClick={onDecks}
      >
        Leitner Box
      </a>
      <div className="navbar-links">
        {currentView === 'settings' ? (
          <Button variant="ghost" size="sm" onClick={onBack}>
            Back
          </Button>
        ) : (
          <>
            <Button variant="ghost" size="sm" onClick={onSettings}>
              Settings
            </Button>
            {(currentView === 'flashcards' || currentView === 'study-session') && deckName && (
              <Button variant="ghost" size="sm" onClick={onBack}>
                Back to Decks
              </Button>
            )}
          </>
        )}
      </div>
    </nav>
  );
}
