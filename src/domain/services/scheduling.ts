import type { Flashcard } from '../entities/flashcard';
import type { LeitnerBox } from '../types';
import { computeNextReviewDate, LEITNER_INTERVAL_DAYS, nextBox } from '../rules/leitner';

export function applyAnswer(
  card: Flashcard,
  known: boolean,
  now: Date,
  testingMode: boolean,
  intervals: Record<LeitnerBox, number> = LEITNER_INTERVAL_DAYS,
): Flashcard {
  const newBox = nextBox(card.box, known);
  return {
    ...card,
    box: newBox,
    nextReviewDate: computeNextReviewDate(newBox, now, testingMode, intervals),
    updatedAt: now,
  };
}

export function isDue(card: Flashcard, now: Date): boolean {
  return card.nextReviewDate.getTime() <= now.getTime();
}
