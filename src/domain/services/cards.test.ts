import { describe, expect, it } from 'vitest';
import type { Flashcard } from '../entities/flashcard';
import type { LeitnerBox } from '../types';
import { filterCards } from './cards';

const FIXED_NOW = new Date('2026-01-01T12:00:00Z');

function makeCard(
  overrides: Partial<Flashcard> & { box?: LeitnerBox } = {},
): Flashcard {
  const box = (overrides.box ?? 1) as LeitnerBox;
  return {
    id: overrides.id ?? 'card-1',
    deckId: 'deck-1',
    question: 'What is 2+2?',
    answer: '4',
    box,
    nextReviewDate: overrides.nextReviewDate ?? new Date('2026-01-01T00:00:00Z'),
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  } as Flashcard;
}

function dueCard(id: string): Flashcard {
  return makeCard({
    id,
    nextReviewDate: new Date('2026-01-01T00:00:00Z'),
  });
}

function notDueCard(id: string): Flashcard {
  return makeCard({
    id,
    nextReviewDate: new Date('2026-01-02T00:00:00Z'),
  });
}

describe('filterCards search', () => {
  const cards = [
    dueCard('a'),
    notDueCard('b'),
    makeCard({
      id: 'c',
      question: 'Capital of France?',
      answer: 'Paris',
      nextReviewDate: new Date('2026-01-01T00:00:00Z'),
    }),
  ];

  it('returns all cards when search is empty', () => {
    const result = filterCards(cards, { query: '', filter: 'all' }, FIXED_NOW);
    expect(result).toHaveLength(3);
  });

  it('searches by question', () => {
    const result = filterCards(
      cards,
      { query: 'capital', filter: 'all' },
      FIXED_NOW,
    );
    expect(result.map(c => c.id)).toEqual(['c']);
  });

  it('searches by answer', () => {
    const result = filterCards(
      cards,
      { query: 'paris', filter: 'all' },
      FIXED_NOW,
    );
    expect(result.map(c => c.id)).toEqual(['c']);
  });

  it('search is case-insensitive', () => {
    const upper = filterCards(cards, { query: 'CAPITAL', filter: 'all' }, FIXED_NOW);
    const lower = filterCards(cards, { query: 'capital', filter: 'all' }, FIXED_NOW);
    expect(upper.map(c => c.id)).toEqual(lower.map(c => c.id));
    expect(upper.map(c => c.id)).toEqual(['c']);
  });

  it('returns empty when no match', () => {
    const result = filterCards(cards, { query: 'zzz', filter: 'all' }, FIXED_NOW);
    expect(result).toHaveLength(0);
  });
});

describe('filterCards due filter', () => {
  const cards = [dueCard('a'), notDueCard('b'), dueCard('c')];

  it('all filter returns all cards', () => {
    const result = filterCards(cards, { query: '', filter: 'all' }, FIXED_NOW);
    expect(result.map(c => c.id)).toEqual(['a', 'b', 'c']);
  });

  it('due filter returns only due cards', () => {
    const result = filterCards(cards, { query: '', filter: 'due' }, FIXED_NOW);
    expect(result.map(c => c.id).sort()).toEqual(['a', 'c']);
  });

  it('not-due filter returns only not-due cards', () => {
    const result = filterCards(
      cards,
      { query: '', filter: 'not-due' },
      FIXED_NOW,
    );
    expect(result.map(c => c.id)).toEqual(['b']);
  });

  it('card due exactly at review timestamp is considered due', () => {
    const exact = makeCard({
      id: 'exact',
      nextReviewDate: FIXED_NOW,
    });
    const result = filterCards(
      [exact],
      { query: '', filter: 'due' },
      FIXED_NOW,
    );
    expect(result.map(c => c.id)).toEqual(['exact']);
  });
});

describe('filterCards combined search and filter', () => {
  const cards = [
    makeCard({
      id: 'a',
      question: 'What is the capital of Japan?',
      answer: 'Tokyo',
      nextReviewDate: new Date('2026-01-01T00:00:00Z'),
    }),
    makeCard({
      id: 'b',
      question: 'What is 2+2?',
      answer: '4',
      nextReviewDate: new Date('2026-01-02T00:00:00Z'),
    }),
    makeCard({
      id: 'c',
      question: 'Capital of France?',
      answer: 'Paris',
      nextReviewDate: new Date('2026-01-01T00:00:00Z'),
    }),
  ];

  it('search + due filter', () => {
    const result = filterCards(
      cards,
      { query: 'capital', filter: 'due' },
      FIXED_NOW,
    );
    expect(result.map(c => c.id).sort()).toEqual(['a', 'c']);
  });

  it('search + not-due filter', () => {
    const result = filterCards(
      cards,
      { query: '2+2', filter: 'not-due' },
      FIXED_NOW,
    );
    expect(result.map(c => c.id)).toEqual(['b']);
  });

  it('clearing search restores full filtered list', () => {
    const withSearch = filterCards(cards, { query: 'tokyo', filter: 'all' }, FIXED_NOW);
    const cleared = filterCards(cards, { query: '', filter: 'all' }, FIXED_NOW);
    expect(withSearch).toHaveLength(1);
    expect(cleared).toHaveLength(3);
  });
});
