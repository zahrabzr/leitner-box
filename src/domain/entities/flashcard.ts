import type { LeitnerBox } from '../types';

export interface Flashcard {
  id: string;
  deckId: string;
  question: string;
  answer: string;
  box: LeitnerBox;
  nextReviewDate: Date;
  createdAt: Date;
  updatedAt: Date;
  clozeSource?: string;
  clozePhrase?: string;
  clozeOccurrence?: number;
}

export function isCloceCard(card: Flashcard): boolean {
  return typeof card.clozeSource === 'string' && card.clozeSource.length > 0;
}
