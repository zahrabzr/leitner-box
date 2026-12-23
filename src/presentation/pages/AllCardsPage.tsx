import { useState, useEffect, type ChangeEvent } from 'react';
import { filterCards, type CardFilter } from '../../domain/services/cards';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { EmptyState } from '../components/EmptyState';
import { Nav } from '../components/Nav';
import { useAppState } from '../../app/use-app-state';

interface AllCardsPageProps {
  onBack: () => void;
  onDeckSelect: (deckId: string) => void;
}

export function AllCardsPage({ onBack, onDeckSelect }: AllCardsPageProps) {
  const { state } = useAppState();

  const [now, setNow] = useState<Date | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [cardFilter, setCardFilter] = useState<CardFilter>('all');

  useEffect(() => {
    const tick = (): void => setNow(new Date());
    tick();
    const intervalId = setInterval(tick, 60000);
    return () => clearInterval(intervalId);
  }, []);

  const filteredCards = filterCards(state.flashcards, { query: searchQuery, filter: cardFilter }, now);

  function handleSearchChange(e: ChangeEvent<HTMLInputElement>): void {
    setSearchQuery(e.target.value);
  }

  function handleFilterChange(value: CardFilter): void {
    setCardFilter(value);
  }

  function formatDate(date: Date): string {
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  return (
    <div className="page">
      <Nav currentView="decks" onDecks={onBack} onBack={onBack} />
      <div className="page-header">
        <h1 className="page-title">All Cards</h1>
        <div className="page-actions">
          <div className="search-filter">
            <Input
              label="Search"
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder="Search question or answer..."
            />
            <div className="filter-group" role="group" aria-label="Filter cards">
              <label className="filter-label">Show:</label>
              <Button
                variant={cardFilter === 'all' ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => handleFilterChange('all')}
              >
                All
              </Button>
              <Button
                variant={cardFilter === 'due' ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => handleFilterChange('due')}
              >
                Due
              </Button>
              <Button
                variant={cardFilter === 'not-due' ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => handleFilterChange('not-due')}
              >
                Not Due
              </Button>
            </div>
          </div>
        </div>
      </div>

      {state.flashcards.length === 0 ? (
        <EmptyState
          icon="🃏"
          title="No cards yet"
          description="Create your first flashcard in a deck to get started."
        />
      ) : filteredCards.length === 0 ? (
        <EmptyState
          icon="🔍"
          title="No cards found"
          description={
            searchQuery.length > 0
              ? 'No cards match your search.'
              : cardFilter !== 'all'
                ? `No ${cardFilter} cards found.`
                : ''
          }
        />
      ) : (
        <ul className="list">
          {filteredCards.map(card => {
            const deck = state.decks.find(d => d.id === card.deckId);
            const deckName = deck ? deck.name : 'Unknown deck';
            const isDue = now
              ? card.nextReviewDate.getTime() <= now.getTime()
              : false;
            const dueText = isDue ? 'Due now' : formatDate(card.nextReviewDate);
            return (
              <li key={card.id} className="list-item">
                <div className="list-item-content">
                  <div
                    className="list-item-title"
                    role="button"
                    tabIndex={0}
                    onClick={() => onDeckSelect(card.deckId)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') onDeckSelect(card.deckId);
                    }}
                  >
                    {card.question}
                    <span className={`badge badge-box-${card.box}`}>
                      Box {card.box}
                    </span>
                  </div>
                  <div className="list-item-subtitle">
                    <span className="deck-name">{deckName}</span>
                    {' • '}
                    {dueText}
                  </div>
                  <div className="list-item-subtitle">{card.answer}</div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
