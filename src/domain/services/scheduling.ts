import type { Flashcard } from '../entities/flashcard';
import { computeNextReviewDate, nextBox } from '../rules/leitner';

export function applyAnswer(
  card: Flashcard,
  known: boolean,
  now: Date,
  testingMode: boolean,
): Flashcard {
  const newBox = nextBox(card.box, known);
  return {
    ...card,
    box: newBox,
    nextReviewDate: computeNextReviewDate(newBox, now, testingMode),
    updatedAt: now,
  };
}

export function isDue(card: Flashcard, now: Date): boolean {
  return card.nextReviewDate.getTime() <= now.getTime();
}
