export type LeitnerBox = 1 | 2 | 3 | 4 | 5;

export type StudySessionStatus = 'not-started' | 'in-progress' | 'completed';

export type StudyMode = 'normal' | 'timed';

export type ReviewIntervalUnit = 'days' | 'minutes';

export interface ReviewInterval {
  value: number;
  unit: ReviewIntervalUnit;
}
