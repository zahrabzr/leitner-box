import type { LeitnerBox } from '../types';

export interface IntervalValidationError {
  box: LeitnerBox;
  message: string;
}

export function validateIntervals(
  intervals: Partial<Record<LeitnerBox, unknown>>,
): { valid: boolean; errors: IntervalValidationError[] } {
  const errors: IntervalValidationError[] = [];
  for (const box of [1, 2, 3, 4, 5] as LeitnerBox[]) {
    const value = intervals[box];
    if (value === undefined || value === null || value === '') {
      errors.push({ box, message: `Box ${box} interval is required.` });
      continue;
    }
    const num =
      typeof value === 'string' ? Number(value) : value;
    if (typeof num !== 'number' || !Number.isInteger(num)) {
      errors.push({ box, message: `Box ${box} interval must be a whole number.` });
      continue;
    }
    if (num <= 0) {
      errors.push({ box, message: `Box ${box} interval must be greater than zero.` });
    }
  }
  return { valid: errors.length === 0, errors };
}

export function toIntervalMap(
  raw: Partial<Record<LeitnerBox, string | number | null | undefined>>,
): Record<LeitnerBox, number> {
  const result: Record<LeitnerBox, number> = {} as Record<LeitnerBox, number>;
  for (const box of [1, 2, 3, 4, 5] as LeitnerBox[]) {
    const value = raw[box];
    if (value === undefined || value === null || value === '') {
      result[box] = 1;
      continue;
    }
    const num = typeof value === 'string' ? Number(value) : value;
    result[box] = typeof num === 'number' && Number.isInteger(num) ? num : 1;
  }
  return result;
}
