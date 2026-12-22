import { useState, type ChangeEvent, type FormEvent } from 'react';
import type { Deck } from '../../domain/entities/deck';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { Nav } from '../components/Nav';
import { useAppState } from '../../app/use-app-state';

interface DecksPageProps {
  onDeckSelect: (deckId: string) => void;
  onStudy: (deckId: string, mode?: 'normal' | 'timed') => void;
}

export function DecksPage({ onDeckSelect, onStudy }: DecksPageProps) {
  const {
    state,
    addDeck,
    updateDeck,
    deleteDeck,
    deleteFlashcard,
  } = useAppState();
  const decks = state.decks;

  const [createOpen, setCreateOpen] = useState(false);
  const [createName, setCreateName] = useState('');
  const [createError, setCreateError] = useState('');

  const [editDeckId, setEditDeckId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editError, setEditError] = useState('');

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const flashcardCounts = decks.map(d => {
    const count = state.flashcards.filter(f => f.deckId === d.id).length;
    return { deckId: d.id, count };
  });

  function handleCreateChange(e: ChangeEvent<HTMLInputElement>): void {
    setCreateName(e.target.value);
    setCreateError('');
  }

  function handleCreateSubmit(e: FormEvent): void {
    e.preventDefault();
    setCreateError('');
    const trimmed = createName.trim();
    if (trimmed.length === 0) {
      setCreateError('Deck name is required.');
      return;
    }
    if (decks.some(d => d.name.toLowerCase() === trimmed.toLowerCase())) {
      setCreateError('A deck with this name already exists.');
      return;
    }
    const now = new Date().toISOString();
    const deck: Deck = {
      id: crypto.randomUUID(),
      name: trimmed,
      createdAt: new Date(now),
      updatedAt: new Date(now),
    };
    addDeck(deck);
    setCreateName('');
    setCreateOpen(false);
  }

  function handleEditChange(e: ChangeEvent<HTMLInputElement>): void {
    setEditName(e.target.value);
    setEditError('');
  }

  function handleEditSubmit(e: FormEvent, deck: Deck): void {
    e.preventDefault();
    setEditError('');
    const trimmed = editName.trim();
    if (trimmed.length === 0) {
      setEditError('Deck name is required.');
      return;
    }
    if (
      decks.some(
        d => d.id !== deck.id && d.name.toLowerCase() === trimmed.toLowerCase(),
      )
    ) {
      setEditError('A deck with this name already exists.');
      return;
    }
    updateDeck({ ...deck, name: trimmed, updatedAt: new Date() });
    setEditDeckId(null);
    setEditName('');
  }

  function handleDeleteConfirm(): void {
    const deck = decks.find(d => d.id === confirmDeleteId);
    if (!deck) return;
    state.flashcards
      .filter(f => f.deckId === deck.id)
      .forEach(f => deleteFlashcard(f.id));
    deleteDeck(deck.id);
    setConfirmDeleteId(null);
  }

  return (
    <div className="page">
      <Nav
        currentView="decks"
        onDecks={() => {}}
        onBack={() => {}}
      />
      <div className="page-header">
        <h1 className="page-title">Decks</h1>
        <div className="page-actions">
          <Button variant="primary" onClick={() => setCreateOpen(true)}>
            Add Deck
          </Button>
        </div>
      </div>

      {createOpen && (
        <div className="card">
          <h2 className="page-title">Create Deck</h2>
          <form onSubmit={handleCreateSubmit} className="card-body">
            <Input
              label="Deck name"
              value={createName}
              onChange={handleCreateChange}
              error={createError}
              autoFocus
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

      {decks.length === 0 ? (
        <EmptyState
          icon="📚"
          title="No decks yet"
          description="Create your first deck to get started."
          action={
            <Button variant="primary" onClick={() => setCreateOpen(true)}>
              Add Deck
            </Button>
          }
        />
      ) : (
        <ul className="list">
          {decks.map(deck => {
            const countInfo = flashcardCounts.find(c => c.deckId === deck.id);
            const cardCount = countInfo?.count ?? 0;
            const isEditing = editDeckId === deck.id;
            return (
              <li key={deck.id} className="list-item">
                <div className="list-item-content">
                  {isEditing ? (
                    <form onSubmit={e => handleEditSubmit(e, deck)}>
                      <Input
                        label="Name"
                        value={editName}
                        onChange={handleEditChange}
                        error={editError}
                        autoFocus
                      />
                      <div className="card-footer">
                        <Button variant="ghost" size="sm" type="button" onClick={() => {
                          setEditDeckId(null);
                          setEditName('');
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
                        onClick={() => onDeckSelect(deck.id)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') onDeckSelect(deck.id);
                        }}
                      >
                        {deck.name}
                      </div>
                      <div className="list-item-subtitle">
                        {cardCount} flashcard{cardCount !== 1 ? 's' : ''}
                      </div>
                    </>
                  )}
                </div>
                <div className="list-item-actions">
                  {!isEditing && (
                    <Button variant="ghost" size="sm" title="Rename deck" onClick={(e) => {
                      e.stopPropagation();
                      setEditDeckId(deck.id);
                      setEditName(deck.name);
                      setEditError('');
                    }}>
                      Rename
                    </Button>
                  )}
                  {!isEditing && (
                    <Button variant="primary" size="sm" onClick={(e) => {
                      e.stopPropagation();
                      onStudy(deck.id);
                    }}>
                      Study
                    </Button>
                  )}
                  {!isEditing && (
                    <Button variant="ghost" size="sm" onClick={(e) => {
                      e.stopPropagation();
                      onStudy(deck.id, 'timed');
                    }}>
                      Timed
                    </Button>
                  )}
                  {!isEditing && (
                    <Button
                      variant="danger"
                      size="sm"
                      title="Delete deck"
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmDeleteId(deck.id);
                      }}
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
          title="Delete deck"
          description="This will also delete all flashcards in this deck."
          confirmLabel="Delete"
          cancelLabel="Cancel"
          confirmVariant="danger"
        />
      )}
    </div>
  );
}
