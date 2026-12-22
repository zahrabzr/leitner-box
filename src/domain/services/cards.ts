import type { Flashcard } from '../entities/flashcard';
import { isDue } from './scheduling';

export type CardFilter = 'all' | 'due' | 'not-due';

export interface CardSearchFilter {
  query: string;
  filter: CardFilter;
}

export function filterCards(
  cards: Flashcard[],
  searchFilter: CardSearchFilter,
  now: Date | null,
): Flashcard[] {
  const { query, filter } = searchFilter;
  const normalizedQuery = query.trim().toLowerCase();

  let result = cards;

  if (normalizedQuery.length > 0) {
    result = result.filter(
      card =>
        card.question.toLowerCase().includes(normalizedQuery) ||
        card.answer.toLowerCase().includes(normalizedQuery),
    );
  }

  if (filter === 'due' && now) {
    result = result.filter(card => isDue(card, now));
  } else if (filter === 'not-due' && now) {
    result = result.filter(card => !isDue(card, now));
  }

  return result;
}
