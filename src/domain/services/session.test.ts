import { describe, expect, it } from 'vitest';
import type { Flashcard } from '../entities/flashcard';
import type { StudySession } from '../entities/study-session';
import type { LeitnerBox } from '../types';
import {
  answerCard,
  completeSession,
  createSession,
  getDueCards,
  getNearestReviewDate,
  getNextUnansweredCard,
  getSessionStats,
  getUnfinishedSessionGlobally,
} from './session';
import { defaultIntervals } from '../entities/application-settings';

const FIXED_NOW = new Date('2026-01-01T12:00:00Z');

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

describe('getDueCards', () => {
  it('returns only cards whose nextReviewDate is in the past or now', () => {
    const cards = [
      makeCard({ id: 'a', nextReviewDate: new Date('2026-01-01T00:00:00Z') }),
      makeCard({ id: 'b', nextReviewDate: new Date('2026-01-02T00:00:00Z') }),
      makeCard({ id: 'c', nextReviewDate: new Date('2025-12-31T00:00:00Z') }),
    ];
    const due = getDueCards(cards, FIXED_NOW);
    expect(due.map(c => c.id)).toEqual(['c', 'a']);
  });

  it('sorts by oldest nextReviewDate first', () => {
    const cards = [
      makeCard({ id: 'a', nextReviewDate: new Date('2026-01-01T06:00:00Z') }),
      makeCard({ id: 'b', nextReviewDate: new Date('2026-01-01T00:00:00Z') }),
      makeCard({ id: 'c', nextReviewDate: new Date('2026-01-01T03:00:00Z') }),
    ];
    const due = getDueCards(cards, FIXED_NOW);
    expect(due.map(c => c.id)).toEqual(['b', 'c', 'a']);
  });

  it('returns empty array when no cards are due', () => {
    const cards = [
      makeCard({ id: 'a', nextReviewDate: new Date('2026-01-02T00:00:00Z') }),
    ];
    expect(getDueCards(cards, FIXED_NOW)).toEqual([]);
  });
});

describe('getNearestReviewDate', () => {
  it('returns the nearest upcoming review date', () => {
    const cards = [
      makeCard({ id: 'a', nextReviewDate: new Date('2026-01-05T00:00:00Z') }),
      makeCard({ id: 'b', nextReviewDate: new Date('2026-01-03T00:00:00Z') }),
      makeCard({ id: 'c', nextReviewDate: new Date('2026-01-02T00:00:00Z') }),
    ];
    const nearest = getNearestReviewDate(cards, FIXED_NOW);
    expect(nearest?.getTime()).toBe(new Date('2026-01-02T00:00:00Z').getTime());
  });

  it('returns null when all cards are due', () => {
    const cards = [
      makeCard({ id: 'a', nextReviewDate: new Date('2026-01-01T00:00:00Z') }),
    ];
    expect(getNearestReviewDate(cards, FIXED_NOW)).toBeNull();
  });

  it('returns null when there are no cards', () => {
    expect(getNearestReviewDate([], FIXED_NOW)).toBeNull();
  });
});

describe('createSession', () => {
  it('creates an in-progress session with default values', () => {
    const session = createSession({
      deckId: 'deck-1',
      cardIds: ['card-1', 'card-2'],
      now: FIXED_NOW,
    });
    expect(session.id).toBeDefined();
    expect(session.deckId).toBe('deck-1');
    expect(session.status).toBe('in-progress');
    expect(session.mode).toBe('normal');
    expect(session.startedAt.getTime()).toBe(FIXED_NOW.getTime());
    expect(session.completedAt).toBeNull();
    expect(session.answers).toEqual([]);
    expect(session.cardIds).toEqual(['card-1', 'card-2']);
    expect(session.correctCount).toBe(0);
    expect(session.incorrectCount).toBe(0);
    expect(session.durationSeconds).toBe(0);
  });
});

describe('answerCard', () => {
  it('advances a card to the next box on a correct answer', () => {
    const session = makeSession();
    const card = makeCard({ box: 1 });
    const now = new Date('2026-01-01T12:00:00Z');

    const result = answerCard({ session, card, known: true, now, testingMode: false, intervals: defaultIntervals() });

    expect(result.updatedCard.box).toBe(2);
    expect(result.session.correctCount).toBe(1);
    expect(result.session.incorrectCount).toBe(0);
    expect(result.session.answers).toHaveLength(1);
    expect(result.session.answers[0].known).toBe(true);
    expect(result.session.answers[0].previousBox).toBe(1);
    expect(result.session.answers[0].newBox).toBe(2);
    expect(result.cardChangedBox).toBe(true);
  });

  it('keeps Box 5 at Box 5 on a correct answer', () => {
    const session = makeSession();
    const card = makeCard({ box: 5 });
    const now = new Date('2026-01-01T12:00:00Z');

    const result = answerCard({ session, card, known: true, now, testingMode: false, intervals: defaultIntervals() });

    expect(result.updatedCard.box).toBe(5);
    expect(result.cardChangedBox).toBe(false);
  });

  it('returns a card to Box 1 on an incorrect answer', () => {
    const session = makeSession();
    const card = makeCard({ box: 4 });
    const now = new Date('2026-01-01T12:00:00Z');

    const result = answerCard({ session, card, known: false, now, testingMode: false, intervals: defaultIntervals() });

    expect(result.updatedCard.box).toBe(1);
    expect(result.session.correctCount).toBe(0);
    expect(result.session.incorrectCount).toBe(1);
    expect(result.session.answers[0].previousBox).toBe(4);
    expect(result.session.answers[0].newBox).toBe(1);
    expect(result.cardChangedBox).toBe(true);
  });

  it('prevents duplicate answers for the same card', () => {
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
    const card = makeCard({ box: 2 });
    const now = new Date('2026-01-01T12:00:00Z');

    const result = answerCard({ session, card, known: false, now, testingMode: false, intervals: defaultIntervals() });

    expect(result.session.answers).toHaveLength(1);
    expect(result.session.correctCount).toBe(1);
    expect(result.session.incorrectCount).toBe(0);
    expect(result.cardChangedBox).toBe(false);
  });

  it('uses minute-based intervals in testing mode', () => {
    const session = makeSession();
    const card = makeCard({ box: 1 });
    const now = new Date('2026-01-01T12:00:00Z');

    const result = answerCard({ session, card, known: true, now, testingMode: true, intervals: defaultIntervals() });

    expect(result.updatedCard.box).toBe(2);
    expect(result.updatedCard.nextReviewDate.getTime()).toBe(
      new Date('2026-01-01T12:02:00Z').getTime(),
    );
  });
});

describe('completeSession', () => {
  it('marks a session as completed with duration', () => {
    const session = makeSession({ startedAt: new Date('2026-01-01T12:00:00Z') });
    const now = new Date('2026-01-01T12:05:30Z');

    const completed = completeSession(session, now);

    expect(completed.status).toBe('completed');
    expect(completed.completedAt?.getTime()).toBe(now.getTime());
    expect(completed.durationSeconds).toBe(330);
  });

  it('does not modify an already completed session', () => {
    const session = makeSession({
      status: 'completed',
      completedAt: new Date('2026-01-01T12:00:00Z'),
      durationSeconds: 100,
    });
    const now = new Date('2026-01-01T13:00:00Z');

    const completed = completeSession(session, now);

    expect(completed.durationSeconds).toBe(100);
    expect(completed.completedAt?.getTime()).toBe(
      new Date('2026-01-01T12:00:00Z').getTime(),
    );
  });
});

describe('getNextUnansweredCard', () => {
  it('returns the first card not yet answered', () => {
    const session = makeSession({
      answers: [{ cardId: 'card-1', known: true, answeredAt: FIXED_NOW, previousBox: 1, newBox: 2 }],
    });
    const cardsById: Record<string, Flashcard> = {
      'card-1': makeCard({ id: 'card-1' }),
      'card-2': makeCard({ id: 'card-2' }),
      'card-3': makeCard({ id: 'card-3' }),
    };

    const next = getNextUnansweredCard(session, cardsById);
    expect(next?.id).toBe('card-2');
  });

  it('skips deleted cards (not in cardsById)', () => {
    const session = makeSession({
      cardIds: ['card-1', 'card-2', 'card-3'],
      answers: [{ cardId: 'card-1', known: true, answeredAt: FIXED_NOW, previousBox: 1, newBox: 2 }],
    });
    const cardsById: Record<string, Flashcard> = {
      'card-1': makeCard({ id: 'card-1' }),
      'card-3': makeCard({ id: 'card-3' }),
    };

    const next = getNextUnansweredCard(session, cardsById);
    expect(next?.id).toBe('card-3');
  });

  it('returns undefined when all cards are answered', () => {
    const session = makeSession({
      cardIds: ['card-1', 'card-2'],
      answers: [
        { cardId: 'card-1', known: true, answeredAt: FIXED_NOW, previousBox: 1, newBox: 2 },
        { cardId: 'card-2', known: false, answeredAt: FIXED_NOW, previousBox: 2, newBox: 1 },
      ],
    });
    const cardsById: Record<string, Flashcard> = {
      'card-1': makeCard({ id: 'card-1' }),
      'card-2': makeCard({ id: 'card-2' }),
    };

    expect(getNextUnansweredCard(session, cardsById)).toBeUndefined();
  });
});

describe('getSessionStats', () => {
  it('computes correct statistics', () => {
    const session = makeSession({
      correctCount: 3,
      incorrectCount: 1,
      durationSeconds: 90,
      answers: [
        { cardId: 'c1', known: true, answeredAt: FIXED_NOW, previousBox: 1, newBox: 2 },
        { cardId: 'c2', known: true, answeredAt: FIXED_NOW, previousBox: 2, newBox: 3 },
        { cardId: 'c3', known: false, answeredAt: FIXED_NOW, previousBox: 3, newBox: 1 },
        { cardId: 'c4', known: true, answeredAt: FIXED_NOW, previousBox: 1, newBox: 1 },
      ],
    });

    const stats = getSessionStats(session);

    expect(stats.correct).toBe(3);
    expect(stats.incorrect).toBe(1);
    expect(stats.successPercentage).toBe(75);
    expect(stats.durationSeconds).toBe(90);
    expect(stats.cardsChangedBox).toBe(3);
  });

  it('returns 0% success when no answers', () => {
    const session = makeSession();
    const stats = getSessionStats(session);
    expect(stats.successPercentage).toBe(0);
  });
});

describe('getUnfinishedSessionGlobally', () => {
  it('returns the single in-progress session', () => {
    const sessions = [
      makeSession({ status: 'completed' }),
      makeSession({ id: 's2', status: 'in-progress' }),
      makeSession({ id: 's3', status: 'not-started' }),
    ];

    const result = getUnfinishedSessionGlobally(sessions);
    expect(result?.id).toBe('s2');
  });

  it('returns undefined when no session is in-progress', () => {
    const sessions = [
      makeSession({ status: 'completed' }),
      makeSession({ id: 's2', status: 'not-started' }),
    ];

    expect(getUnfinishedSessionGlobally(sessions)).toBeUndefined();
  });
});

describe('timed mode', () => {
  it('creates a session in timed mode when mode is specified', () => {
    const session = createSession({
      deckId: 'deck-1',
      cardIds: ['card-1'],
      now: FIXED_NOW,
      mode: 'timed',
    });
    expect(session.mode).toBe('timed');
    expect(session.expiredCount).toBe(0);
  });

  it('defaults to normal mode when mode is not specified', () => {
    const session = createSession({
      deckId: 'deck-1',
      cardIds: ['card-1'],
      now: FIXED_NOW,
    });
    expect(session.mode).toBe('normal');
  });

  it('records a timed-out answer as incorrect and increments expiredCount', () => {
    const session = makeSession();
    const card = makeCard({ box: 2 });
    const now = new Date('2026-01-01T12:00:00Z');

    const result = answerCard({
      session,
      card,
      known: false,
      now,
      testingMode: false,
      intervals: defaultIntervals(),
      timedOut: true,
    });

    expect(result.updatedCard.box).toBe(1);
    expect(result.session.correctCount).toBe(0);
    expect(result.session.incorrectCount).toBe(1);
    expect(result.session.expiredCount).toBe(1);
    expect(result.session.answers[0].known).toBe(false);
  });

  it('counts multiple timeouts and keeps normal answers separate', () => {
    const session = makeSession();
    const card1 = makeCard({ id: 'card-1', box: 1 });
    const card2 = makeCard({ id: 'card-2', box: 1 });
    const now = new Date('2026-01-01T12:00:00Z');

    const step1 = answerCard({
      session,
      card: card1,
      known: false,
      now,
      testingMode: false,
      intervals: defaultIntervals(),
      timedOut: true,
    });
    const step2 = answerCard({
      session: step1.session,
      card: card2,
      known: true,
      now,
      testingMode: false,
      intervals: defaultIntervals(),
      timedOut: false,
    });

    expect(step2.session.correctCount).toBe(1);
    expect(step2.session.incorrectCount).toBe(1);
    expect(step2.session.expiredCount).toBe(1);
  });

  it('does not count a normal incorrect answer as expired', () => {
    const session = makeSession();
    const card = makeCard({ box: 1 });
    const now = new Date('2026-01-01T12:00:00Z');

    const result = answerCard({
      session,
      card,
      known: false,
      now,
      testingMode: false,
      intervals: defaultIntervals(),
      timedOut: false,
    });

    expect(result.session.incorrectCount).toBe(1);
    expect(result.session.expiredCount).toBe(0);
  });

  it('prevents duplicate timeout submissions', () => {
    const session = makeSession();
    const card = makeCard({ box: 2 });
    const now = new Date('2026-01-01T12:00:00Z');

    const first = answerCard({
      session,
      card,
      known: false,
      now,
      testingMode: false,
      intervals: defaultIntervals(),
      timedOut: true,
    });
    const second = answerCard({
      session: first.session,
      card,
      known: false,
      now,
      testingMode: false,
      intervals: defaultIntervals(),
      timedOut: true,
    });

    expect(second.session.answers).toHaveLength(1);
    expect(second.session.expiredCount).toBe(1);
    expect(second.session.incorrectCount).toBe(1);
  });

  it('includes expiredCount in session stats', () => {
    const session = makeSession({
      correctCount: 3,
      incorrectCount: 1,
      expiredCount: 2,
      durationSeconds: 90,
      answers: [],
    });
    const stats = getSessionStats(session);
    expect(stats.expiredCount).toBe(2);
    expect(stats.correct).toBe(3);
    expect(stats.incorrect).toBe(1);
  });
});

describe('session lifecycle regression (complete → study again)', () => {
  it('createSession creates an in-progress session', () => {
    const session = createSession({
      deckId: 'deck-1',
      cardIds: ['card-1'],
      now: FIXED_NOW,
    });
    expect(session.status).toBe('in-progress');
  });

  it('completeSession marks session as completed', () => {
    const session = makeSession({ startedAt: FIXED_NOW });
    const now = new Date('2026-01-01T12:05:00Z');
    const completed = completeSession(session, now);
    expect(completed.status).toBe('completed');
    expect(completed.completedAt?.getTime()).toBe(now.getTime());
  });

  it('getUnfinishedSessionGlobally excludes completed sessions', () => {
    const sessions = [
      makeSession({ id: 's1', status: 'completed' }),
      makeSession({ id: 's2', status: 'completed' }),
      makeSession({ id: 's3', status: 'not-started' }),
    ];
    expect(getUnfinishedSessionGlobally(sessions)).toBeUndefined();
  });

  it('getUnfinishedSessionGlobally returns the single in-progress session', () => {
    const sessions = [
      makeSession({ id: 's1', status: 'completed' }),
      makeSession({ id: 's2', status: 'in-progress' }),
      makeSession({ id: 's3', status: 'completed' }),
    ];
    const result = getUnfinishedSessionGlobally(sessions);
    expect(result?.id).toBe('s2');
    expect(result?.status).toBe('in-progress');
  });

  it('after completing a session, a new session can be created for the same deck', () => {
    const completed = completeSession(
      makeSession({ id: 'old-session', deckId: 'deck-1' }),
      FIXED_NOW,
    );
    expect(completed.status).toBe('completed');

    const allSessions = [completed];
    const unfinished = getUnfinishedSessionGlobally(allSessions);
    expect(unfinished).toBeUndefined();

    const newSession = createSession({
      deckId: 'deck-1',
      cardIds: ['card-1', 'card-2'],
      now: FIXED_NOW,
    });
    expect(newSession.status).toBe('in-progress');
    expect(newSession.id).not.toBe('old-session');
    expect(newSession.deckId).toBe('deck-1');
  });

  it('all cards answered but session never finished remains in-progress until finishSession is called', () => {
    const session = makeSession({
      cardIds: ['card-1', 'card-2'],
      answers: [
        { cardId: 'card-1', known: true, answeredAt: FIXED_NOW, previousBox: 1, newBox: 2 },
        { cardId: 'card-2', known: false, answeredAt: FIXED_NOW, previousBox: 2, newBox: 1 },
      ],
      correctCount: 1,
      incorrectCount: 1,
    });
    expect(session.status).toBe('in-progress');
    expect(session.answers.length).toBe(session.cardIds.length);

    const completed = completeSession(session, FIXED_NOW);
    expect(completed.status).toBe('completed');
  });

  it('startOrResumeSession logic: all cards answered → unansweredCards is empty (session not resumed)', () => {
    const session = makeSession({
      cardIds: ['card-1', 'card-2'],
      answers: [
        { cardId: 'card-1', known: true, answeredAt: FIXED_NOW, previousBox: 1, newBox: 2 },
        { cardId: 'card-2', known: false, answeredAt: FIXED_NOW, previousBox: 2, newBox: 1 },
      ],
    });

    const cardsById: Record<string, Flashcard> = {
      'card-1': makeCard({ id: 'card-1' }),
      'card-2': makeCard({ id: 'card-2' }),
    };

    const unansweredCards = session.cardIds
      .map(cardId => cardsById[cardId])
      .filter(
        (card): card is Flashcard =>
          !!card &&
          !session.answers.some(a => a.cardId === card.id),
      );

    expect(unansweredCards.length).toBe(0);
  });

  it('startOrResumeSession logic: unanswered cards exist → session is resumed', () => {
    const session = makeSession({
      cardIds: ['card-1', 'card-2'],
      answers: [
        { cardId: 'card-1', known: true, answeredAt: FIXED_NOW, previousBox: 1, newBox: 2 },
      ],
      correctCount: 1,
    });

    const cardsById: Record<string, Flashcard> = {
      'card-1': makeCard({ id: 'card-1' }),
      'card-2': makeCard({ id: 'card-2' }),
    };

    const unansweredCards = session.cardIds
      .map(cardId => cardsById[cardId])
      .filter(
        (card): card is Flashcard =>
          !!card &&
          !session.answers.some(a => a.cardId === card.id),
      );

    expect(unansweredCards.length).toBe(1);
    expect(unansweredCards[0]?.id).toBe('card-2');
  });

  it('deleted cards are skipped when computing unanswered cards', () => {
    const session = makeSession({
      cardIds: ['card-1', 'card-deleted'],
      answers: [
        { cardId: 'card-1', known: true, answeredAt: FIXED_NOW, previousBox: 1, newBox: 2 },
      ],
    });

    const cardsById: Record<string, Flashcard> = {
      'card-1': makeCard({ id: 'card-1' }),
    };

    const unansweredCards = session.cardIds
      .map(cardId => cardsById[cardId])
      .filter(
        (card): card is Flashcard =>
          !!card &&
          !session.answers.some(a => a.cardId === card.id),
      );

    expect(unansweredCards.length).toBe(0);
  });

  it('new session has different ID than completed session', () => {
    const completed = completeSession(
      makeSession({ id: 'completed-session', deckId: 'deck-1' }),
      FIXED_NOW,
    );
    expect(completed.status).toBe('completed');

    const newSession = createSession({
      deckId: 'deck-1',
      cardIds: ['card-1'],
      now: FIXED_NOW,
    });

    expect(newSession.status).toBe('in-progress');
    expect(newSession.id).not.toBe(completed.id);
    expect(newSession.deckId).toBe('deck-1');
    expect(newSession.cardIds).toEqual(['card-1']);
    expect(newSession.correctCount).toBe(0);
    expect(newSession.incorrectCount).toBe(0);
    expect(newSession.expiredCount).toBe(0);
    expect(newSession.durationSeconds).toBe(0);
  });
});
