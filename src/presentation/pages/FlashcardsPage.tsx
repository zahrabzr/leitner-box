import { useState, useEffect, type ChangeEvent, type FormEvent } from 'react';
import type { LeitnerBox } from '../../domain/types';
import type { Flashcard } from '../../domain/entities/flashcard';
import { computeNextReviewDate } from '../../domain/rules/leitner';
import { filterCards, type CardFilter } from '../../domain/services/cards';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { Nav } from '../components/Nav';
import { useAppState } from '../../app/use-app-state';

interface FlashcardsPageProps {
  deckId: string;
  deckName: string;
  onBack: () => void;
}

export function FlashcardsPage({ deckId, deckName, onBack }: FlashcardsPageProps) {
  const {
    state,
    addFlashcard,
    updateFlashcard,
    deleteFlashcard,
  } = useAppState();

  const deckCards = state.flashcards.filter(f => f.deckId === deckId);

  const [now, setNow] = useState<Date | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const tick = (): void => setNow(new Date());
    tick();
    const intervalId = setInterval(tick, 60000);
    return () => clearInterval(intervalId);
  }, []);
  const [cardFilter, setCardFilter] = useState<CardFilter>('all');

  const [createOpen, setCreateOpen] = useState(false);
  const [createQuestion, setCreateQuestion] = useState('');
  const [createAnswer, setCreateAnswer] = useState('');
  const [createError, setCreateError] = useState('');

  const [editCardId, setEditCardId] = useState<string | null>(null);
  const [editQuestion, setEditQuestion] = useState('');
  const [editAnswer, setEditAnswer] = useState('');
  const [editError, setEditError] = useState('');

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredCards = filterCards(deckCards, { query: searchQuery, filter: cardFilter }, now);

  function handleSearchChange(e: ChangeEvent<HTMLInputElement>): void {
    setSearchQuery(e.target.value);
  }

  function handleFilterChange(value: CardFilter): void {
    setCardFilter(value);
  }

  function handleCreateChange(
    e: ChangeEvent<HTMLInputElement>,
    field: 'question' | 'answer',
  ): void {
    if (field === 'question') setCreateQuestion(e.target.value);
    else setCreateAnswer(e.target.value);
    setCreateError('');
  }

  function handleCreateSubmit(e: FormEvent): void {
    e.preventDefault();
    setCreateError('');
    const question = createQuestion.trim();
    const answer = createAnswer.trim();
    if (question.length === 0 || answer.length === 0) {
      setCreateError('Question and answer are both required.');
      return;
    }
    const now = new Date();
    const card: Flashcard = {
      id: crypto.randomUUID(),
      deckId,
      question,
      answer,
      box: 1 as LeitnerBox,
      nextReviewDate: computeNextReviewDate(
        1,
        now,
        state.settings.testingMode,
        state.settings.intervals,
      ),
      createdAt: now,
      updatedAt: now,
    };
    addFlashcard(card);
    setCreateQuestion('');
    setCreateAnswer('');
    setCreateOpen(false);
  }

  function handleEditChange(
    e: ChangeEvent<HTMLInputElement>,
    field: 'question' | 'answer',
  ): void {
    if (field === 'question') setEditQuestion(e.target.value);
    else setEditAnswer(e.target.value);
    setEditError('');
  }

  function handleEditSubmit(e: FormEvent): void {
    e.preventDefault();
    setEditError('');
    const question = editQuestion.trim();
    const answer = editAnswer.trim();
    if (question.length === 0 || answer.length === 0) {
      setEditError('Question and answer are both required.');
      return;
    }
    const card = deckCards.find(f => f.id === editCardId);
    if (!card) return;
    updateFlashcard({
      ...card,
      question,
      answer,
      updatedAt: new Date(),
    });
    setEditCardId(null);
    setEditQuestion('');
    setEditAnswer('');
  }

  function handleDeleteConfirm(): void {
    const card = deckCards.find(f => f.id === confirmDeleteId);
    if (!card) return;
    deleteFlashcard(card.id);
    setConfirmDeleteId(null);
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
      <Nav
        currentView="flashcards"
        deckName={deckName}
        onDecks={onBack}
        onBack={onBack}
      />
      <div className="page-header">
        <h1 className="page-title">{deckName}</h1>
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
            <Button variant="primary" onClick={() => setCreateOpen(true)}>
              Add Flashcard
            </Button>
          </div>
        </div>
      </div>

      {createOpen && (
        <div className="card">
          <h2 className="page-title">Create Flashcard</h2>
          <form onSubmit={handleCreateSubmit} className="card-body">
            <Input
              label="Question"
              value={createQuestion}
              onChange={e => handleCreateChange(e, 'question')}
              error={createError}
              autoFocus
            />
            <Input
              label="Answer"
              value={createAnswer}
              onChange={e => handleCreateChange(e, 'answer')}
              error={createError}
            />
            <div className="card-footer">
              <Button variant="ghost" size="sm" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit">
                Create
              </Button>
            </div>
          </form>
        </div>
      )}

      {filteredCards.length === 0 ? (
        <EmptyState
          icon="🃏"
          title="No flashcards found"
          description={
            searchQuery.length > 0
              ? 'No flashcards match your search.'
              : cardFilter !== 'all'
                ? `No ${cardFilter} cards found.`
                : 'Create your first flashcard for this deck.'
          }
          action={
            <Button variant="primary" onClick={() => setCreateOpen(true)}>
              Add Flashcard
            </Button>
          }
        />
      ) : (
        <ul className="list">
          {filteredCards.map(card => {
            const isEditing = editCardId === card.id;
            return (
              <li key={card.id} className="list-item">
                <div className="list-item-content">
                  {isEditing ? (
                    <form onSubmit={handleEditSubmit}>
                      <Input
                        label="Question"
                        value={editQuestion}
                        onChange={e => handleEditChange(e, 'question')}
                        error={editError}
                        autoFocus
                      />
                      <Input
                        label="Answer"
                        value={editAnswer}
                        onChange={e => handleEditChange(e, 'answer')}
                        error={editError}
                      />
                      <div className="card-footer">
                        <Button variant="ghost" size="sm" type="button" onClick={() => {
                          setEditCardId(null);
                          setEditQuestion('');
                          setEditAnswer('');
                          setEditError('');
                        }}>
                          Cancel
                        </Button>
                        <Button variant="primary" size="sm" type="submit">
                          Save
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div
                        className="list-item-title"
                        role="button"
                        tabIndex={0}
                      >
                        {card.question}
                      </div>
                      <div className="list-item-subtitle">
                        {card.answer}
                      </div>
                      <div className="list-item-subtitle">
                        <span className={`badge badge-box-${card.box}`}>Box {card.box}</span>{' '}
                        • Review {formatDate(card.nextReviewDate)}
                      </div>
                    </>
                  )}
                </div>
                <div className="list-item-actions">
                  {!isEditing && (
                    <Button variant="ghost" size="sm" onClick={() => {
                      setEditCardId(card.id);
                      setEditQuestion(card.question);
                      setEditAnswer(card.answer);
                      setEditError('');
                    }}>
                      Edit
                    </Button>
                  )}
                  {!isEditing && (
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => setConfirmDeleteId(card.id)}
                    >
                      Delete
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {confirmDeleteId !== null && (
        <ConfirmDialog
          open={true}
          onClose={() => setConfirmDeleteId(null)}
          onConfirm={handleDeleteConfirm}
          title="Delete flashcard"
          description="This action cannot be undone."
          confirmLabel="Delete"
          cancelLabel="Cancel"
          confirmVariant="danger"
        />
      )}
    </div>
  );
}
