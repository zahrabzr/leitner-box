import type { Flashcard } from '../entities/flashcard';
import type { StudySession, StudySessionAnswer } from '../entities/study-session';
import type { LeitnerBox, StudyMode } from '../types';
import { applyAnswer as applyCardAnswer, isDue } from './scheduling';

export function getDueCards(cards: Flashcard[], now: Date): Flashcard[] {
  return cards
    .filter(card => isDue(card, now))
    .sort((a, b) => a.nextReviewDate.getTime() - b.nextReviewDate.getTime());
}

export function getNearestReviewDate(cards: Flashcard[], now: Date): Date | null {
  const upcoming = cards
    .filter(card => !isDue(card, now))
    .map(card => card.nextReviewDate.getTime());
  if (upcoming.length === 0) return null;
  return new Date(Math.min(...upcoming));
}

export interface CreateSessionInput {
  deckId: string;
  cardIds: string[];
  now: Date;
  mode?: StudyMode;
}

export function createSession(input: CreateSessionInput): StudySession {
  const startedAt = new Date(input.now.getTime());
  return {
    id: crypto.randomUUID(),
    deckId: input.deckId,
    status: 'in-progress',
    mode: input.mode ?? 'normal',
    startedAt,
    completedAt: null,
    answers: [],
    cardIds: input.cardIds,
    expiredCount: 0,
    correctCount: 0,
    incorrectCount: 0,
    durationSeconds: 0,
  };
}

export interface AnswerCardInput {
  session: StudySession;
  card: Flashcard;
  known: boolean;
  now: Date;
  testingMode: boolean;
  intervals: Record<LeitnerBox, number>;
  timedOut?: boolean;
}

export function answerCard(input: AnswerCardInput): {
  session: StudySession;
  updatedCard: Flashcard;
  cardChangedBox: boolean;
} {
  const {
    session,
    card,
    known,
    now,
    testingMode,
    intervals,
    timedOut = false,
  } = input;

  if (session.answers.some(a => a.cardId === card.id)) {
    return { session, updatedCard: card, cardChangedBox: false };
  }

  const previousBox = card.box;
  const updatedCard = applyCardAnswer(card, known, now, testingMode, intervals);
  const newBox = updatedCard.box;
  const cardChangedBox = previousBox !== newBox;

  const answer: StudySessionAnswer = {
    cardId: card.id,
    known,
    answeredAt: now,
    previousBox,
    newBox,
  };

  const updatedSession: StudySession = {
    ...session,
    answers: [...session.answers, answer],
    expiredCount: session.expiredCount + (timedOut ? 1 : 0),
    correctCount: session.correctCount + (known ? 1 : 0),
    incorrectCount: session.incorrectCount + (known ? 0 : 1),
  };

  return { session: updatedSession, updatedCard, cardChangedBox };
}

export function completeSession(session: StudySession, now: Date): StudySession {
  if (session.status === 'completed') return session;
  return {
    ...session,
    status: 'completed',
    completedAt: new Date(now.getTime()),
    durationSeconds: Math.floor((now.getTime() - session.startedAt.getTime()) / 1000),
  };
}

export function getNextUnansweredCard(
  session: StudySession,
  cardsById: Record<string, Flashcard>,
): Flashcard | undefined {
  const answeredCardIds = new Set(session.answers.map(a => a.cardId));
  for (const cardId of session.cardIds) {
    if (answeredCardIds.has(cardId)) continue;
    const card = cardsById[cardId];
    if (card) return card;
  }
  return undefined;
}

export function getSessionStats(session: StudySession): {
  correct: number;
  incorrect: number;
  expiredCount: number;
  successPercentage: number;
  durationSeconds: number;
  cardsChangedBox: number;
} {
  const total = session.correctCount + session.incorrectCount;
  const successPercentage = total === 0 ? 0 : Math.round((session.correctCount / total) * 100);
  const cardsChangedBox = session.answers.filter(a => a.previousBox !== a.newBox).length;
  return {
    correct: session.correctCount,
    incorrect: session.incorrectCount,
    expiredCount: session.expiredCount,
    successPercentage,
    durationSeconds: session.durationSeconds,
    cardsChangedBox,
  };
}

export function getUnfinishedSessionGlobally(
  sessions: StudySession[],
): StudySession | undefined {
  return sessions.find(s => s.status === 'in-progress');
}
