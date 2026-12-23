import { useState, useEffect, type ChangeEvent, type FormEvent } from 'react';
import type { LeitnerBox } from '../../domain/types';
import type { Flashcard } from '../../domain/entities/flashcard';
import { computeNextReviewDate } from '../../domain/rules/leitner';
import { filterCards, type CardFilter } from '../../domain/services/cards';
import {
  parseClozeSource,
  reconcileClozeCards,
  hideBlankAt,
} from '../../domain/services/cloze';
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
  const [createMode, setCreateMode] = useState<'normal' | 'cloze'>('normal');
  const [createQuestion, setCreateQuestion] = useState('');
  const [createAnswer, setCreateAnswer] = useState('');
  const [createClozeSource, setCreateClozeSource] = useState('');
  const [createError, setCreateError] = useState('');

  const [editCardId, setEditCardId] = useState<string | null>(null);
  const [editQuestion, setEditQuestion] = useState('');
  const [editAnswer, setEditAnswer] = useState('');
  const [editClozeSource, setEditClozeSource] = useState('');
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
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    field: 'question' | 'answer' | 'clozeSource',
  ): void {
    if (field === 'question') setCreateQuestion(e.target.value);
    else if (field === 'answer') setCreateAnswer(e.target.value);
    else setCreateClozeSource(e.target.value);
    setCreateError('');
  }

  function handleCreateSubmit(e: FormEvent): void {
    e.preventDefault();
    setCreateError('');
    const now = new Date();

    if (createMode === 'normal') {
      const question = createQuestion.trim();
      const answer = createAnswer.trim();
      if (question.length === 0 || answer.length === 0) {
        setCreateError('Question and answer are both required.');
        return;
      }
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
      return;
    }

    const source = createClozeSource.trim();
    const parsed = parseClozeSource(source);
    if (!parsed.ok) {
      setCreateError(parsed.error);
      return;
    }
    const existingClozeCards = deckCards.filter(
      card => typeof card.clozeSource === 'string' && card.clozeSource.length > 0,
    );
    const result = reconcileClozeCards(
      deckId,
      source,
      existingClozeCards,
      now,
      state.settings.intervals,
    );
    if (!result.reconciliation) {
      setCreateError('Failed to parse cloze source.');
      return;
    }
    for (const card of result.reconciliation.create) {
      addFlashcard(card);
    }
    for (const card of result.reconciliation.keep) {
      updateFlashcard(card);
    }
    for (const id of result.reconciliation.remove) {
      deleteFlashcard(id);
    }
    setCreateClozeSource('');
    setCreateOpen(false);
  }

  function handleEditChange(
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    field: 'question' | 'answer' | 'clozeSource',
  ): void {
    if (field === 'question') setEditQuestion(e.target.value);
    else if (field === 'answer') setEditAnswer(e.target.value);
    else setEditClozeSource(e.target.value);
    setEditError('');
  }

  function handleEditSubmit(e: FormEvent): void {
    e.preventDefault();
    setEditError('');
    const card = deckCards.find(f => f.id === editCardId);
    if (!card) return;
    const now = new Date();

    const isCloce = typeof card.clozeSource === 'string' && card.clozeSource.length > 0;

    if (isCloce) {
      const source = editClozeSource.trim();
      const parsed = parseClozeSource(source);
      if (!parsed.ok) {
        setEditError(parsed.error);
        return;
      }
      const existingClozeCards = deckCards.filter(
        c => c.id !== card.id && typeof c.clozeSource === 'string' && c.clozeSource.length > 0 && c.clozeSource === card.clozeSource,
      );
      const allExisting = [card, ...existingClozeCards];
      const result = reconcileClozeCards(
        deckId,
        source,
        allExisting,
        now,
        state.settings.intervals,
      );
      if (!result.reconciliation) {
        setEditError('Failed to parse cloze source.');
        return;
      }
      for (const c of result.reconciliation.create) {
        addFlashcard(c);
      }
      for (const c of result.reconciliation.keep) {
        updateFlashcard(c);
      }
      for (const id of result.reconciliation.remove) {
        deleteFlashcard(id);
      }
      setEditCardId(null);
      setEditClozeSource('');
      setEditQuestion('');
      setEditAnswer('');
      return;
    }

    const question = editQuestion.trim();
    const answer = editAnswer.trim();
    if (question.length === 0 || answer.length === 0) {
      setEditError('Question and answer are both required.');
      return;
    }
    updateFlashcard({
      ...card,
      question,
      answer,
      updatedAt: now,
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

  function isCloceCard(card: Flashcard): card is Flashcard & { clozeSource: string; clozeOccurrence: number } {
    return typeof card.clozeSource === 'string' && card.clozeSource.length > 0 && typeof card.clozeOccurrence === 'number';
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
            <Button variant="primary" onClick={() => {
              setCreateMode('normal');
              setCreateOpen(true);
            }}>
              Add Flashcard
            </Button>
            <Button variant="ghost" onClick={() => {
              setCreateMode('cloze');
              setCreateOpen(true);
            }}>
              Add Cloze
            </Button>
          </div>
        </div>
      </div>

      {createOpen && (
        <div className="card">
          <h2 className="page-title">
            {createMode === 'normal' ? 'Create Flashcard' : 'Create Cloze Card'}
          </h2>
          <form onSubmit={handleCreateSubmit} className="card-body">
            {createMode === 'normal' ? (
              <>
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
              </>
            ) : (
              <>
                <label className="input-label">Source text</label>
                <p className="input-label">
                  Use square brackets to mark hidden phrases, e.g.
                  <code style={{ fontFamily: 'monospace' }}>The capital of [Iran] is [Tehran].</code>
                </p>
                <textarea
                  className="input"
                  value={createClozeSource}
                  onChange={e => handleCreateChange(e, 'clozeSource')}
                  rows={4}
                  placeholder="The capital of [Iran] is [Tehran]."
                />
                {createError && <span className="error">{createError}</span>}
              </>
            )}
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
            <Button variant="primary" onClick={() => {
              setCreateMode('normal');
              setCreateOpen(true);
            }}>
              Add Flashcard
            </Button>
          }
        />
      ) : (
        <ul className="list">
          {filteredCards.map(card => {
            const isEditing = editCardId === card.id;
            const cloce = isCloceCard(card);
            return (
              <li key={card.id} className="list-item">
                <div className="list-item-content">
                  {isEditing ? (
                    <form onSubmit={handleEditSubmit}>
                      {cloce ? (
                        <>
                          <label className="input-label">Source text</label>
                          <textarea
                            className="input"
                            value={editClozeSource}
                            onChange={e => handleEditChange(e as unknown as ChangeEvent<HTMLInputElement>, 'clozeSource')}
                            rows={4}
                          />
                          {editError && <span className="error">{editError}</span>}
                          <div className="card-footer">
                            <Button variant="ghost" size="sm" type="button" onClick={() => {
                              setEditCardId(null);
                              setEditClozeSource('');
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
                        </>
                      ) : (
                        <>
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
                        </>
                      )}
                    </form>
                  ) : (
                    <>
                      <div
                        className="list-item-title"
                        role="button"
                        tabIndex={0}
                      >
                        {cloce ? hideBlankAt(card.clozeSource, card.clozeOccurrence ?? 0) : card.question}
                        <span className={`badge badge-cloze`}>Cloze</span>
                      </div>
                      <div className="list-item-subtitle">
                        {cloce ? card.answer : card.answer}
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
                      if (cloce) {
                        setEditClozeSource(card.clozeSource ?? '');
                        setEditQuestion('');
                        setEditAnswer('');
                      } else {
                        setEditQuestion(card.question);
                        setEditAnswer(card.answer);
                        setEditClozeSource('');
                      }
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
