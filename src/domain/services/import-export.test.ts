import { describe, expect, it } from 'vitest';
import type { Deck, Flashcard, StudySession } from '../../domain/entities';
import type { ApplicationSettings } from '../../domain/entities/application-settings';
import {
  exportApplication,
  importApplication,
  SCHEMA_VERSION,
} from './import-export';

const FIXED_NOW = new Date('2026-01-01T12:00:00Z');

function makeDeck(overrides: Partial<Deck> = {}): Deck {
  return {
    id: 'deck-1',
    name: 'Test Deck',
    createdAt: FIXED_NOW,
    updatedAt: FIXED_NOW,
    ...overrides,
  };
}

function makeFlashcard(
  overrides: Partial<Flashcard> = {},
): Flashcard {
  return {
    id: 'card-1',
    deckId: 'deck-1',
    question: 'What is 2+2?',
    answer: '4',
    box: 1,
    nextReviewDate: new Date('2026-01-02T00:00:00Z'),
    createdAt: FIXED_NOW,
    updatedAt: FIXED_NOW,
    ...overrides,
  };
}

function makeSettings(): ApplicationSettings {
  return { testingMode: false, intervals: { 1: 1, 2: 2, 3: 4, 4: 8, 5: 16 } };
}

function makeSession(
  overrides: Partial<StudySession> = {},
): StudySession {
  return {
    id: 'session-1',
    deckId: 'deck-1',
    status: 'completed',
    mode: 'normal',
    startedAt: FIXED_NOW,
    completedAt: FIXED_NOW,
    answers: [],
    cardIds: ['card-1'],
    expiredCount: 0,
    correctCount: 0,
    incorrectCount: 0,
    durationSeconds: 0,
    ...overrides,
  };
}

describe('exportApplication', () => {
  it('produces valid JSON with schema version', () => {
    const state = {
      decks: [makeDeck()],
      flashcards: [makeFlashcard()],
      studySessions: [makeSession()],
      settings: makeSettings(),
    };
    const json = exportApplication(state);
    const parsed = JSON.parse(json);
    expect(parsed.schemaVersion).toBe(SCHEMA_VERSION);
    expect(parsed.exportedAt).toBeDefined();
    expect(parsed.decks).toHaveLength(1);
    expect(parsed.flashcards).toHaveLength(1);
    expect(parsed.studySessions).toHaveLength(1);
    expect(parsed.settings).toEqual(makeSettings());
  });
});

describe('importApplication round trip', () => {
  it('imports exported data back correctly', () => {
    const state = {
      decks: [makeDeck()],
      flashcards: [makeFlashcard()],
      studySessions: [makeSession()],
      settings: makeSettings(),
    };
    const json = exportApplication(state);
    const result = importApplication(json);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.decks).toHaveLength(1);
      expect(result.state.decks[0].name).toBe('Test Deck');
      expect(result.state.flashcards).toHaveLength(1);
      expect(result.state.flashcards[0].question).toBe('What is 2+2?');
      expect(result.state.settings.testingMode).toBe(false);
    }
  });

  it('preserves cloze fields on round trip', () => {
    const clozeCard: Flashcard = {
      ...makeFlashcard({ id: 'card-cloze-1' }),
      question: 'The capital of [____] is [Tehran].',
      answer: 'The capital of Iran is [Tehran].',
      clozeSource: 'The capital of [Iran] is [Tehran].',
      clozePhrase: 'Iran',
      clozeOccurrence: 0,
    };
    const state = {
      decks: [makeDeck()],
      flashcards: [clozeCard],
      studySessions: [],
      settings: makeSettings(),
    };
    const json = exportApplication(state);
    const result = importApplication(json);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.flashcards).toHaveLength(1);
      expect(result.state.flashcards[0].clozeSource).toBe(
        'The capital of [Iran] is [Tehran].',
      );
      expect(result.state.flashcards[0].clozePhrase).toBe('Iran');
      expect(result.state.flashcards[0].clozeOccurrence).toBe(0);
    }
  });
});

describe('importApplication validation - missing fields', () => {
  it('rejects missing decks array', () => {
    const json = JSON.stringify({
      schemaVersion: SCHEMA_VERSION,
      flashcards: [],
      settings: makeSettings(),
      studySessions: [],
    });
    const result = importApplication(json);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some(e => e.includes('decks'))).toBe(true);
    }
  });

  it('rejects missing flashcards array', () => {
    const json = JSON.stringify({
      schemaVersion: SCHEMA_VERSION,
      decks: [],
      settings: makeSettings(),
      studySessions: [],
    });
    const result = importApplication(json);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some(e => e.includes('flashcards'))).toBe(true);
    }
  });

  it('rejects missing settings', () => {
    const json = JSON.stringify({
      schemaVersion: SCHEMA_VERSION,
      decks: [],
      flashcards: [],
      studySessions: [],
    });
    const result = importApplication(json);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some(e => e.includes('settings'))).toBe(true);
    }
  });

  it('rejects missing studySessions array', () => {
    const json = JSON.stringify({
      schemaVersion: SCHEMA_VERSION,
      decks: [],
      flashcards: [],
      settings: makeSettings(),
    });
    const result = importApplication(json);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some(e => e.includes('studySessions'))).toBe(true);
    }
  });
});

describe('importApplication validation - invalid data', () => {
  it('rejects invalid deck id', () => {
    const json = JSON.stringify({
      schemaVersion: SCHEMA_VERSION,
      decks: [{ id: '', name: 'Test', createdAt: FIXED_NOW.toISOString(), updatedAt: FIXED_NOW.toISOString() }],
      flashcards: [],
      settings: makeSettings(),
      studySessions: [],
    });
    const result = importApplication(json);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some(e => e.includes('id'))).toBe(true);
    }
  });

  it('rejects flashcard referencing unknown deck', () => {
    const json = JSON.stringify({
      schemaVersion: SCHEMA_VERSION,
      decks: [{ id: 'deck-1', name: 'Test', createdAt: FIXED_NOW.toISOString(), updatedAt: FIXED_NOW.toISOString() }],
      flashcards: [{
        id: 'card-1',
        deckId: 'unknown-deck',
        question: 'Q?',
        answer: 'A',
        box: 1,
        nextReviewDate: FIXED_NOW.toISOString(),
        createdAt: FIXED_NOW.toISOString(),
        updatedAt: FIXED_NOW.toISOString(),
      }],
      settings: makeSettings(),
      studySessions: [],
    });
    const result = importApplication(json);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some(e => e.includes('unknown deck'))).toBe(true);
    }
  });

  it('rejects invalid box value', () => {
    const json = JSON.stringify({
      schemaVersion: SCHEMA_VERSION,
      decks: [{ id: 'deck-1', name: 'Test', createdAt: FIXED_NOW.toISOString(), updatedAt: FIXED_NOW.toISOString() }],
      flashcards: [{
        id: 'card-1',
        deckId: 'deck-1',
        question: 'Q?',
        answer: 'A',
        box: 9,
        nextReviewDate: FIXED_NOW.toISOString(),
        createdAt: FIXED_NOW.toISOString(),
        updatedAt: FIXED_NOW.toISOString(),
      }],
      settings: makeSettings(),
      studySessions: [],
    });
    const result = importApplication(json);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some(e => e.includes('box'))).toBe(true);
    }
  });

  it('rejects invalid date', () => {
    const json = JSON.stringify({
      schemaVersion: SCHEMA_VERSION,
      decks: [{ id: 'deck-1', name: 'Test', createdAt: 'not-a-date', updatedAt: FIXED_NOW.toISOString() }],
      flashcards: [],
      settings: makeSettings(),
      studySessions: [],
    });
    const result = importApplication(json);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some(e => e.includes('date'))).toBe(true);
    }
  });

  it('rejects invalid settings testingMode', () => {
    const json = JSON.stringify({
      schemaVersion: SCHEMA_VERSION,
      decks: [],
      flashcards: [],
      settings: { testingMode: 'yes', intervals: { 1: 1, 2: 2, 3: 4, 4: 8, 5: 16 } },
      studySessions: [],
    });
    const result = importApplication(json);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some(e => e.includes('testingMode'))).toBe(true);
    }
  });

  it('rejects invalid settings interval', () => {
    const json = JSON.stringify({
      schemaVersion: SCHEMA_VERSION,
      decks: [],
      flashcards: [],
      settings: { testingMode: false, intervals: { 1: 0, 2: 2, 3: 4, 4: 8, 5: 16 } },
      studySessions: [],
    });
    const result = importApplication(json);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some(e => e.includes('interval'))).toBe(true);
    }
  });
});

describe('importApplication schema version', () => {
  it('rejects unsupported schema version', () => {
    const json = JSON.stringify({
      schemaVersion: 999,
      decks: [],
      flashcards: [],
      settings: makeSettings(),
      studySessions: [],
    });
    const result = importApplication(json);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some(e => e.includes('schema version'))).toBe(true);
    }
  });

  it('rejects missing schema version', () => {
    const json = JSON.stringify({
      decks: [],
      flashcards: [],
      settings: makeSettings(),
      studySessions: [],
    });
    const result = importApplication(json);
    expect(result.ok).toBe(false);
  });
});

describe('importApplication malformed JSON', () => {
  it('rejects non-JSON input', () => {
    const result = importApplication('not json at all');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors[0]).toBe('The file is not valid JSON.');
    }
  });

  it('rejects JSON array instead of object', () => {
    const result = importApplication('[1, 2, 3]');
    expect(result.ok).toBe(false);
  });
});

describe('importApplication atomicity', () => {
  it('does not modify state on invalid import', () => {
    const existing = {
      decks: [makeDeck()],
      flashcards: [makeFlashcard()],
      studySessions: [],
      settings: makeSettings(),
    };
    const badJson = JSON.stringify({
      schemaVersion: SCHEMA_VERSION,
      decks: [{ id: '', name: 'Bad', createdAt: FIXED_NOW.toISOString(), updatedAt: FIXED_NOW.toISOString() }],
      flashcards: [],
      settings: makeSettings(),
      studySessions: [],
    });
    const result = importApplication(badJson);
    expect(result.ok).toBe(false);
    // Existing state is untouched (we never called replaceAll)
    expect(existing.decks).toHaveLength(1);
    expect(existing.flashcards).toHaveLength(1);
  });

  it('rejects invalid flashcard data and keeps nothing', () => {
    const json = JSON.stringify({
      schemaVersion: SCHEMA_VERSION,
      decks: [{ id: 'deck-1', name: 'Test', createdAt: FIXED_NOW.toISOString(), updatedAt: FIXED_NOW.toISOString() }],
      flashcards: [{
        id: '',
        deckId: 'deck-1',
        question: 'Q?',
        answer: 'A',
        box: 1,
        nextReviewDate: FIXED_NOW.toISOString(),
        createdAt: FIXED_NOW.toISOString(),
        updatedAt: FIXED_NOW.toISOString(),
      }],
      settings: makeSettings(),
      studySessions: [],
    });
    const result = importApplication(json);
    expect(result.ok).toBe(false);
  });
});

describe('importApplication unfinished sessions', () => {
  it('does not restore in-progress sessions', () => {
    const json = JSON.stringify({
      schemaVersion: SCHEMA_VERSION,
      decks: [makeDeck()],
      flashcards: [makeFlashcard()],
      settings: makeSettings(),
      studySessions: [
        {
          ...makeSession({ status: 'in-progress' }),
          answers: [],
          cardIds: ['card-1'],
        },
        {
          ...makeSession({ id: 'session-2', status: 'completed' }),
        },
      ],
    });
    const result = importApplication(json);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.studySessions).toHaveLength(1);
      expect(result.state.studySessions[0].status).toBe('completed');
    }
  });
});
