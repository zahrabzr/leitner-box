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
}
