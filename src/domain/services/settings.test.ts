import { describe, expect, it } from 'vitest';
import type { Flashcard } from '../entities/flashcard';
import type { StudySession } from '../entities/study-session';
import type { LeitnerBox } from '../types';
import { defaultIntervals, defaultSettings } from '../entities/application-settings';
import { validateIntervals } from './settings';
import { answerCard } from './session';
import {
  computeNextReviewDate,
  LEITNER_INTERVAL_DAYS,
  reviewInterval,
} from '../rules/leitner';
import { LocalStorageRepository } from '../../infrastructure/storage/local-storage-repository';

const FIXED_NOW = new Date('2026-01-01T00:00:00Z');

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

function makeSession(
  overrides: Partial<StudySession> = {},
): StudySession {
  return {
    id: 'session-1',
    deckId: 'deck-1',
    status: 'in-progress',
    mode: 'normal',
    startedAt: FIXED_NOW,
    completedAt: null,
    answers: [],
    cardIds: ['card-1', 'card-2'],
    expiredCount: 0,
    correctCount: 0,
    incorrectCount: 0,
    durationSeconds: 0,
    ...overrides,
  };
}

describe('defaultSettings', () => {
  it('has testingMode disabled by default', () => {
    expect(defaultSettings().testingMode).toBe(false);
  });

  it('has PRD default intervals for normal mode (days)', () => {
    expect(defaultSettings().intervals).toEqual({ 1: 1, 2: 2, 3: 4, 4: 8, 5: 16 });
  });

  it('defaultIntervals matches PRD', () => {
    expect(defaultIntervals()).toEqual({ 1: 1, 2: 2, 3: 4, 4: 8, 5: 16 });
  });
});

describe('validateIntervals', () => {
  it('accepts valid positive integer intervals', () => {
    const result = validateIntervals({ 1: 1, 2: 2, 3: 4, 4: 8, 5: 16 });
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('rejects zero interval', () => {
    const result = validateIntervals({ 1: 0, 2: 2, 3: 4, 4: 8, 5: 16 });
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.box === 1)).toBe(true);
  });

  it('rejects negative interval', () => {
    const result = validateIntervals({ 1: -1, 2: 2, 3: 4, 4: 8, 5: 16 });
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.box === 1)).toBe(true);
  });

  it('rejects non-integer interval', () => {
    const result = validateIntervals({ 1: 1.5, 2: 2, 3: 4, 4: 8, 5: 16 });
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.box === 1)).toBe(true);
  });

  it('rejects missing interval', () => {
    const result = validateIntervals({ 2: 2, 3: 4, 4: 8, 5: 16 });
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.box === 1)).toBe(true);
  });

  it('reports all invalid boxes', () => {
    const result = validateIntervals({ 1: 0, 2: -1, 3: 4, 4: 8, 5: 16 });
    expect(result.valid).toBe(false);
    expect(result.errors.map(e => e.box).sort()).toEqual([1, 2]);
  });

  it('accepts intervals greater than zero', () => {
    const result = validateIntervals({ 1: 100, 2: 3, 3: 7, 4: 14, 5: 30 });
    expect(result.valid).toBe(true);
  });
});

describe('normal mode scheduling intervals', () => {
  it('uses day-based intervals in normal mode', () => {
    const result = computeNextReviewDate(1, FIXED_NOW, false);
    expect(result.getTime()).toBe(new Date('2026-01-02T00:00:00Z').getTime());
  });

  it('uses custom intervals in normal mode', () => {
    const intervals = { 1: 3, 2: 2, 3: 4, 4: 8, 5: 16 };
    const result = computeNextReviewDate(1, FIXED_NOW, false, intervals);
    expect(result.getTime()).toBe(new Date('2026-01-04T00:00:00Z').getTime());
  });
});

describe('testing mode scheduling intervals', () => {
  it('uses minute-based intervals in testing mode', () => {
    const result = computeNextReviewDate(1, FIXED_NOW, true);
    expect(result.getTime()).toBe(new Date('2026-01-01T00:01:00Z').getTime());
  });

  it('uses custom intervals in testing mode', () => {
    const intervals = { 1: 5, 2: 2, 3: 4, 4: 8, 5: 16 };
    const result = computeNextReviewDate(1, FIXED_NOW, true, intervals);
    expect(result.getTime()).toBe(new Date('2026-01-01T00:05:00Z').getTime());
  });

  it('reviewInterval reports the correct unit based on mode', () => {
    const normal = reviewInterval(1, false);
    expect(normal.unit).toBe('days');
    const testing = reviewInterval(1, true);
    expect(testing.unit).toBe('minutes');
  });
});

describe('default intervals constant', () => {
  it('LEITNER_INTERVAL_DAYS matches PRD table', () => {
    expect(LEITNER_INTERVAL_DAYS).toEqual({ 1: 1, 2: 2, 3: 4, 4: 8, 5: 16 });
  });

  it('each default interval is a positive integer', () => {
    for (const box of [1, 2, 3, 4, 5] as LeitnerBox[]) {
      const value = LEITNER_INTERVAL_DAYS[box];
      expect(Number.isInteger(value) && value > 0).toBe(true);
    }
  });
});

describe('settings persistence and restoration', () => {
  it('loads default settings when storage is unavailable', () => {
    const repository = new LocalStorageRepository();
    const loaded = repository.loadAll();
    expect(loaded.settings.testingMode).toBe(false);
    expect(loaded.settings.intervals).toEqual(defaultIntervals());
  });
});

describe('session resilience after settings change', () => {
  it('existing session remains valid when intervals are changed', () => {
    const session = makeSession();
    const card = makeCard({ box: 2 });
    const now = FIXED_NOW;

    const result = answerCard({
      session,
      card,
      known: true,
      now,
      testingMode: false,
      intervals: defaultIntervals(),
    });

    expect(result.session.status).toBe('in-progress');
    expect(result.session.answers).toHaveLength(1);
    expect(result.session.correctCount).toBe(1);
    expect(result.cardChangedBox).toBe(true);
  });

  it('session answers are preserved when computing next review with new intervals', () => {
    const session = makeSession({
      answers: [
        {
          cardId: 'card-1',
          known: true,
          answeredAt: FIXED_NOW,
          previousBox: 1,
          newBox: 2,
        },
      ],
      correctCount: 1,
    });
    const card = makeCard({ box: 2, id: 'card-2' });
    const now = FIXED_NOW;

    const result = answerCard({
      session,
      card,
      known: false,
      now,
      testingMode: true,
      intervals: { 1: 1, 2: 5, 3: 4, 4: 8, 5: 16 },
    });

    expect(result.session.incorrectCount).toBe(1);
    expect(result.session.expiredCount).toBe(0);
    expect(result.updatedCard.box).toBe(1);
  });
});

