import type { LeitnerBox, ReviewInterval } from '../types';

export const LEITNER_INTERVAL_DAYS: Readonly<Record<LeitnerBox, number>> = {
  1: 1,
  2: 2,
  3: 4,
  4: 8,
  5: 16,
};

const NEXT_BOX: Readonly<Record<LeitnerBox, LeitnerBox>> = {
  1: 2,
  2: 3,
  3: 4,
  4: 5,
  5: 5,
};

export function nextBox(currentBox: LeitnerBox, known: boolean): LeitnerBox {
  if (!known) {
    return 1;
  }
  return NEXT_BOX[currentBox];
}

export function intervalDays(box: LeitnerBox): number {
  return LEITNER_INTERVAL_DAYS[box];
}

export function reviewInterval(
  box: LeitnerBox,
  testingMode: boolean,
): ReviewInterval {
  const value = LEITNER_INTERVAL_DAYS[box];
  return {
    value,
    unit: testingMode ? 'minutes' : 'days',
  };
}

export function computeNextReviewDate(
  box: LeitnerBox,
  now: Date,
  testingMode: boolean,
): Date {
  const interval = reviewInterval(box, testingMode);
  const milliseconds =
    interval.unit === 'minutes'
      ? interval.value * 60 * 1000
      : interval.value * 24 * 60 * 60 * 1000;
  return new Date(now.getTime() + milliseconds);
}
