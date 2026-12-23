import type { ApplicationSettings, Deck, Flashcard, StudySession } from '../entities';

export const SCHEMA_VERSION = 1;

export interface ExportPayload {
  schemaVersion: number;
  exportedAt: string;
  decks: Deck[];
  flashcards: Flashcard[];
  studySessions: StudySession[];
  settings: ApplicationSettings;
}

export interface ImportSuccess {
  ok: true;
  state: {
    decks: Deck[];
    flashcards: Flashcard[];
    studySessions: StudySession[];
    settings: ApplicationSettings;
  };
}

export interface ImportFailure {
  ok: false;
  errors: string[];
}

export type ImportResult = ImportSuccess | ImportFailure;

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function parseIsoDate(value: unknown): Date | undefined {
  if (typeof value !== 'string') return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function isLeitnerBox(value: unknown): value is 1 | 2 | 3 | 4 | 5 {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5;
}

function validateDeck(raw: unknown, index: number, errors: string[]): Deck | undefined {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    errors.push(`Deck at index ${index} is not an object.`);
    return undefined;
  }
  const obj = raw as Record<string, unknown>;
  let valid = true;
  if (!isNonEmptyString(obj.id)) {
    errors.push(`Deck at index ${index} is missing a valid id.`);
    valid = false;
  }
  if (!isNonEmptyString(obj.name)) {
    errors.push(`Deck at index ${index} is missing a valid name.`);
    valid = false;
  }
  const createdAt = parseIsoDate(obj.createdAt);
  const updatedAt = parseIsoDate(obj.updatedAt);
  if (!createdAt || !updatedAt) {
    errors.push(`Deck at index ${index} has invalid dates.`);
    valid = false;
  }
  if (!valid) return undefined;
  return {
    id: obj.id as string,
    name: obj.name as string,
    createdAt: createdAt as Date,
    updatedAt: updatedAt as Date,
  };
}

function validateFlashcard(
  raw: unknown,
  index: number,
  deckIds: Set<string>,
  errors: string[],
): Flashcard | undefined {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    errors.push(`Flashcard at index ${index} is not an object.`);
    return undefined;
  }
  const obj = raw as Record<string, unknown>;
  let valid = true;
  if (!isNonEmptyString(obj.id)) {
    errors.push(`Flashcard at index ${index} is missing a valid id.`);
    valid = false;
  }
  if (!isNonEmptyString(obj.deckId)) {
    errors.push(`Flashcard at index ${index} is missing a valid deckId.`);
    valid = false;
  } else if (!deckIds.has(obj.deckId as string)) {
    errors.push(`Flashcard at index ${index} references unknown deck ${obj.deckId}.`);
    valid = false;
  }
  if (!isNonEmptyString(obj.question)) {
    errors.push(`Flashcard at index ${index} is missing a valid question.`);
    valid = false;
  }
  if (!isNonEmptyString(obj.answer)) {
    errors.push(`Flashcard at index ${index} is missing a valid answer.`);
    valid = false;
  }
  if (!isLeitnerBox(obj.box)) {
    errors.push(`Flashcard at index ${index} has an invalid box value.`);
    valid = false;
  }
  const nextReviewDate = parseIsoDate(obj.nextReviewDate);
  const createdAt = parseIsoDate(obj.createdAt);
  const updatedAt = parseIsoDate(obj.updatedAt);
  if (!nextReviewDate || !createdAt || !updatedAt) {
    errors.push(`Flashcard at index ${index} has invalid dates.`);
    valid = false;
  }
  if (!valid) return undefined;

  let clozeSource: string | undefined;
  let clozePhrase: string | undefined;
  let clozeOccurrence: number | undefined;
  if (
    typeof obj.clozeSource === 'string' &&
    obj.clozeSource.length > 0 &&
    typeof obj.clozePhrase === 'string' &&
    obj.clozePhrase.length > 0 &&
    typeof obj.clozeOccurrence === 'number' &&
    Number.isInteger(obj.clozeOccurrence) &&
    obj.clozeOccurrence >= 0
  ) {
    clozeSource = obj.clozeSource;
    clozePhrase = obj.clozePhrase;
    clozeOccurrence = obj.clozeOccurrence;
  }

  return {
    id: obj.id as string,
    deckId: obj.deckId as string,
    question: obj.question as string,
    answer: obj.answer as string,
    box: obj.box as 1 | 2 | 3 | 4 | 5,
    nextReviewDate: nextReviewDate as Date,
    createdAt: createdAt as Date,
    updatedAt: updatedAt as Date,
    ...(clozeSource !== undefined ? { clozeSource } : {}),
    ...(clozePhrase !== undefined ? { clozePhrase } : {}),
    ...(clozeOccurrence !== undefined ? { clozeOccurrence } : {}),
  };
}

function validateSettings(raw: unknown, errors: string[]): ApplicationSettings {
  const defaults: ApplicationSettings = {
    testingMode: false,
    intervals: { 1: 1, 2: 2, 3: 4, 4: 8, 5: 16 },
  };
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    errors.push('Settings is not an object.');
    return defaults;
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.testingMode !== 'boolean') {
    errors.push('Settings testingMode is missing or not a boolean.');
  }
  const intervals: Record<1 | 2 | 3 | 4 | 5, number> = {
    1: 1,
    2: 2,
    3: 4,
    4: 8,
    5: 16,
  };
  const rawIntervals = obj.intervals;
  if (
    rawIntervals !== null &&
    rawIntervals !== undefined &&
    typeof rawIntervals === 'object' &&
    !Array.isArray(rawIntervals)
  ) {
    for (const box of [1, 2, 3, 4, 5] as (1 | 2 | 3 | 4 | 5)[]) {
      const value = (rawIntervals as Record<string, unknown>)[String(box)];
      if (typeof value === 'number' && Number.isInteger(value) && value > 0) {
        intervals[box] = value;
      } else {
        errors.push(`Settings interval for box ${box} is invalid.`);
      }
    }
  }
  return { testingMode: obj.testingMode === true, intervals };
}

function validateStudySession(
  raw: unknown,
  index: number,
  errors: string[],
): StudySession | undefined {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    errors.push(`Study session at index ${index} is not an object.`);
    return undefined;
  }
  const obj = raw as Record<string, unknown>;
  let valid = true;
  if (!isNonEmptyString(obj.id)) {
    errors.push(`Study session at index ${index} is missing a valid id.`);
    valid = false;
  }
  if (!isNonEmptyString(obj.deckId)) {
    errors.push(`Study session at index ${index} is missing a valid deckId.`);
    valid = false;
  }
  if (
    obj.status !== 'not-started' &&
    obj.status !== 'in-progress' &&
    obj.status !== 'completed'
  ) {
    errors.push(`Study session at index ${index} has an invalid status.`);
    valid = false;
  }
  if (obj.mode !== 'normal' && obj.mode !== 'timed') {
    errors.push(`Study session at index ${index} has an invalid mode.`);
    valid = false;
  }
  const startedAt = parseIsoDate(obj.startedAt);
  if (!startedAt) {
    errors.push(`Study session at index ${index} has an invalid startedAt.`);
    valid = false;
  }
  let completedAt: Date | null = null;
  if (obj.completedAt !== null && obj.completedAt !== undefined) {
    completedAt = parseIsoDate(obj.completedAt) ?? null;
    if (!completedAt) {
      errors.push(`Study session at index ${index} has an invalid completedAt.`);
      valid = false;
    }
  }
  if (!Array.isArray(obj.answers)) {
    errors.push(`Study session at index ${index} has invalid answers.`);
    valid = false;
  }
  if (
    !Array.isArray(obj.cardIds) ||
    !obj.cardIds.every(id => typeof id === 'string' && id.length > 0)
  ) {
    errors.push(`Study session at index ${index} has invalid cardIds.`);
    valid = false;
  }
  for (const field of [
    'expiredCount',
    'correctCount',
    'incorrectCount',
    'durationSeconds',
  ] as const) {
    if (
      typeof obj[field] !== 'number' ||
      !Number.isInteger(obj[field]) ||
      obj[field] < 0
    ) {
      errors.push(`Study session at index ${index} has invalid ${field}.`);
      valid = false;
    }
  }
  if (!valid) return undefined;

  const answers: {
    cardId: string;
    known: boolean;
    answeredAt: Date;
    previousBox: 1 | 2 | 3 | 4 | 5;
    newBox: 1 | 2 | 3 | 4 | 5;
  }[] = [];
  for (let ai = 0; ai < (obj.answers as unknown[]).length; ai++) {
    const a = (obj.answers as unknown[])[ai];
    if (
      a === null ||
      typeof a !== 'object' ||
      Array.isArray(a) ||
      typeof (a as Record<string, unknown>).cardId !== 'string' ||
      typeof (a as Record<string, unknown>).known !== 'boolean'
    ) {
      errors.push(`Study session ${index} answer ${ai} is invalid.`);
      valid = false;
      continue;
    }
    const answeredAt = parseIsoDate((a as Record<string, unknown>).answeredAt);
    if (!answeredAt) {
      errors.push(`Study session ${index} answer ${ai} has invalid date.`);
      valid = false;
      continue;
    }
    if (
      !isLeitnerBox((a as Record<string, unknown>).previousBox) ||
      !isLeitnerBox((a as Record<string, unknown>).newBox)
    ) {
      errors.push(`Study session ${index} answer ${ai} has invalid box.`);
      valid = false;
      continue;
    }
    answers.push({
      cardId: (a as Record<string, unknown>).cardId as string,
      known: (a as Record<string, unknown>).known as boolean,
      answeredAt: answeredAt as Date,
      previousBox: (a as Record<string, unknown>).previousBox as
        | 1
        | 2
        | 3
        | 4
        | 5,
      newBox: (a as Record<string, unknown>).newBox as 1 | 2 | 3 | 4 | 5,
    });
  }

  return {
    id: obj.id as string,
    deckId: obj.deckId as string,
    status: obj.status as 'not-started' | 'in-progress' | 'completed',
    mode: obj.mode as 'normal' | 'timed',
    startedAt: startedAt as Date,
    completedAt,
    answers,
    cardIds: obj.cardIds as string[],
    expiredCount: obj.expiredCount as number,
    correctCount: obj.correctCount as number,
    incorrectCount: obj.incorrectCount as number,
    durationSeconds: obj.durationSeconds as number,
  };
}

export function exportApplication(state: {
  decks: Deck[];
  flashcards: Flashcard[];
  studySessions: StudySession[];
  settings: ApplicationSettings;
}): string {
  const payload: ExportPayload = {
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    decks: state.decks,
    flashcards: state.flashcards,
    studySessions: state.studySessions,
    settings: state.settings,
  };
  return JSON.stringify(payload, null, 2);
}

export function importApplication(raw: string): ImportResult {
  const errors: string[] = [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, errors: ['The file is not valid JSON.'] };
  }

  if (
    parsed === null ||
    typeof parsed !== 'object' ||
    Array.isArray(parsed)
  ) {
    return { ok: false, errors: ['Import file must contain a JSON object.'] };
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.schemaVersion !== SCHEMA_VERSION) {
    return {
      ok: false,
      errors: [
        `Unsupported schema version ${String(obj.schemaVersion)}. Expected ${SCHEMA_VERSION}.`,
      ],
    };
  }

  const rawDecks = obj.decks;
  const rawFlashcards = obj.flashcards;
  const rawSettings = obj.settings;
  const rawSessions = obj.studySessions;

  if (!Array.isArray(rawDecks)) {
    errors.push('Missing or invalid decks array.');
  }
  if (!Array.isArray(rawFlashcards)) {
    errors.push('Missing or invalid flashcards array.');
  }
  if (rawSettings === null || rawSettings === undefined) {
    errors.push('Missing settings.');
  }
  if (!Array.isArray(rawSessions)) {
    errors.push('Missing or invalid studySessions array.');
  }
  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const decksInput = rawDecks as unknown[];
  const flashcardsInput = rawFlashcards as unknown[];
  const sessionsInput = rawSessions as unknown[];

  const decks: Deck[] = [];
  for (let i = 0; i < decksInput.length; i++) {
    const deck = validateDeck(decksInput[i], i, errors);
    if (deck) decks.push(deck);
  }

  const deckIds = new Set(decks.map(d => d.id));

  const flashcards: Flashcard[] = [];
  for (let i = 0; i < flashcardsInput.length; i++) {
    const card = validateFlashcard(flashcardsInput[i], i, deckIds, errors);
    if (card) flashcards.push(card);
  }

  const settings = validateSettings(rawSettings, errors);

  const sessions: StudySession[] = [];
  for (let i = 0; i < sessionsInput.length; i++) {
    const session = validateStudySession(sessionsInput[i], i, errors);
    if (session && session.status !== 'in-progress') {
      sessions.push(session);
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    state: { decks, flashcards, studySessions: sessions, settings },
  };
}
