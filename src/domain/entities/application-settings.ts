import type { LeitnerBox } from '../types';

export interface ApplicationSettings {
  testingMode: boolean;
  intervals: Record<LeitnerBox, number>;
}

export function defaultSettings(): ApplicationSettings {
  return {
    testingMode: false,
    intervals: { 1: 1, 2: 2, 3: 4, 4: 8, 5: 16 },
  };
}

export function defaultIntervals(): Record<LeitnerBox, number> {
  return { 1: 1, 2: 2, 3: 4, 4: 8, 5: 16 };
}
