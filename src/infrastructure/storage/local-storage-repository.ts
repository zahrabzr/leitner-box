import type {
  ApplicationSettings,
  Deck,
  Flashcard,
  StudySession,
  StudySessionAnswer,
} from '../../domain/entities';
import type { LeitnerBox, StudyMode, StudySessionStatus } from '../../domain/types';
import type {
  DeckRepository,
  FlashcardRepository,
  SettingsRepository,
  StudySessionRepository,
} from '../../application/interfaces/repositories';
import { defaultIntervals } from '../../domain/entities/application-settings';

const STORAGE_KEYS = {
  decks: 'leitner-box:decks',
  flashcards: 'leitner-box:flashcards',
  studySessions: 'leitner-box:study-sessions',
  settings: 'leitner-box:settings',
} as const;

export const DEFAULT_SETTINGS: ApplicationSettings = {
  testingMode: false,
  intervals: defaultIntervals(),
};

function safeStorage(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

function readRaw<T>(key: string, parse: (raw: unknown) => T, defaultValue: T): T {
  const storage = safeStorage();
  if (!storage) return defaultValue;
  try {
    const raw = storage.getItem(key);
    if (raw === null) return defaultValue;
    return parse(JSON.parse(raw));
  } catch {
    return defaultValue;
  }
}

function writeRaw<T>(key: string, value: T): boolean {
  const storage = safeStorage();
  if (!storage) return false;
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function parseDate(value: unknown): Date | undefined {
  if (typeof value !== 'string') return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export { parseDate };

function isLeitnerBox(value: unknown): value is LeitnerBox {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5;
}

function isStudySessionStatus(value: unknown): value is StudySessionStatus {
  return (
    typeof value === 'string' &&
    (value === 'not-started' || value === 'in-progress' || value === 'completed')
  );
}

function isStudyMode(value: unknown): value is StudyMode {
  return typeof value === 'string' && (value === 'normal' || value === 'timed');
}

function parseDeck(raw: unknown): Deck | undefined {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== 'string' || obj.id.length === 0) return undefined;
  if (typeof obj.name !== 'string' || obj.name.length === 0) return undefined;
  const createdAt = parseDate(obj.createdAt);
  const updatedAt = parseDate(obj.updatedAt);
  if (!createdAt || !updatedAt) return undefined;
  return { id: obj.id, name: obj.name, createdAt, updatedAt };
}

function parseFlashcard(raw: unknown): Flashcard | undefined {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== 'string' || obj.id.length === 0) return undefined;
  if (typeof obj.deckId !== 'string' || obj.deckId.length === 0) return undefined;
  if (typeof obj.question !== 'string' || obj.question.length === 0) return undefined;
  if (typeof obj.answer !== 'string' || obj.answer.length === 0) return undefined;
  if (!isLeitnerBox(obj.box)) return undefined;
  const nextReviewDate = parseDate(obj.nextReviewDate);
  const createdAt = parseDate(obj.createdAt);
  const updatedAt = parseDate(obj.updatedAt);
  if (!nextReviewDate || !createdAt || !updatedAt) return undefined;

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
    id: obj.id,
    deckId: obj.deckId,
    question: obj.question,
    answer: obj.answer,
    box: obj.box,
    nextReviewDate,
    createdAt,
    updatedAt,
    ...(clozeSource !== undefined ? { clozeSource } : {}),
    ...(clozePhrase !== undefined ? { clozePhrase } : {}),
    ...(clozeOccurrence !== undefined ? { clozeOccurrence } : {}),
  };
}

function parseStudySessionAnswer(raw: unknown): StudySessionAnswer | undefined {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.cardId !== 'string' || obj.cardId.length === 0) return undefined;
  if (typeof obj.known !== 'boolean') return undefined;
  if (!isLeitnerBox(obj.previousBox)) return undefined;
  if (!isLeitnerBox(obj.newBox)) return undefined;
  const answeredAt = parseDate(obj.answeredAt);
  if (!answeredAt) return undefined;
  return {
    cardId: obj.cardId,
    known: obj.known,
    answeredAt,
    previousBox: obj.previousBox,
    newBox: obj.newBox,
  };
}

function parseStudySession(raw: unknown): StudySession | undefined {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== 'string' || obj.id.length === 0) return undefined;
  if (typeof obj.deckId !== 'string' || obj.deckId.length === 0) return undefined;
  if (!isStudySessionStatus(obj.status)) return undefined;
  if (!isStudyMode(obj.mode)) return undefined;
  const startedAt = parseDate(obj.startedAt);
  if (!startedAt) return undefined;
  let completedAt: Date | null = null;
  if (obj.completedAt !== null && obj.completedAt !== undefined) {
    const parsed = parseDate(obj.completedAt);
    if (!parsed) return undefined;
    completedAt = parsed;
  }
  if (!Array.isArray(obj.answers)) return undefined;
  const answers: StudySessionAnswer[] = [];
  for (const answer of obj.answers) {
    const parsed = parseStudySessionAnswer(answer);
    if (!parsed) return undefined;
    answers.push(parsed);
  }
  if (!Array.isArray(obj.cardIds) || !obj.cardIds.every(id => typeof id === 'string' && id.length > 0)) return undefined;
  const cardIds = obj.cardIds as string[];
  if (
    typeof obj.expiredCount !== 'number' ||
    !Number.isInteger(obj.expiredCount) ||
    obj.expiredCount < 0
  )
    return undefined;
  if (
    typeof obj.correctCount !== 'number' ||
    !Number.isInteger(obj.correctCount) ||
    obj.correctCount < 0
  )
    return undefined;
  if (
    typeof obj.incorrectCount !== 'number' ||
    !Number.isInteger(obj.incorrectCount) ||
    obj.incorrectCount < 0
  )
    return undefined;
  if (
    typeof obj.durationSeconds !== 'number' ||
    !Number.isInteger(obj.durationSeconds) ||
    obj.durationSeconds < 0
  )
    return undefined;
  return {
    id: obj.id,
    deckId: obj.deckId,
    status: obj.status,
    mode: obj.mode,
    startedAt,
    completedAt,
    answers,
    cardIds,
    expiredCount: obj.expiredCount,
    correctCount: obj.correctCount,
    incorrectCount: obj.incorrectCount,
    durationSeconds: obj.durationSeconds,
  };
}

function parseSettings(raw: unknown): ApplicationSettings {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return DEFAULT_SETTINGS;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.testingMode !== 'boolean') return DEFAULT_SETTINGS;

  let intervals: Record<LeitnerBox, number>;
  const rawIntervals = obj.intervals;
  if (
    rawIntervals !== null &&
    rawIntervals !== undefined &&
    typeof rawIntervals === 'object' &&
    !Array.isArray(rawIntervals)
  ) {
    const parsed: Record<LeitnerBox, number> = {} as Record<LeitnerBox, number>;
    let valid = true;
    for (const box of [1, 2, 3, 4, 5] as LeitnerBox[]) {
      const value = (rawIntervals as Record<string, unknown>)[String(box)];
      if (typeof value === 'number' && Number.isInteger(value) && value > 0) {
        parsed[box] = value;
      } else {
        valid = false;
        break;
      }
    }
    intervals = valid ? parsed : defaultIntervals();
  } else {
    intervals = defaultIntervals();
  }

  return { testingMode: obj.testingMode, intervals };
}

function parseDeckArray(raw: unknown): Deck[] {
  if (!Array.isArray(raw)) return [];
  const result: Deck[] = [];
  for (const item of raw) {
    const deck = parseDeck(item);
    if (deck) result.push(deck);
  }
  return result;
}

function parseFlashcardArray(raw: unknown): Flashcard[] {
  if (!Array.isArray(raw)) return [];
  const result: Flashcard[] = [];
  for (const item of raw) {
    const flashcard = parseFlashcard(item);
    if (flashcard) result.push(flashcard);
  }
  return result;
}

function parseStudySessionArray(raw: unknown): StudySession[] {
  if (!Array.isArray(raw)) return [];
  const result: StudySession[] = [];
  for (const item of raw) {
    const session = parseStudySession(item);
    if (session) result.push(session);
  }
  return result;
}

export interface PersistedState {
  decks: Deck[];
  flashcards: Flashcard[];
  studySessions: StudySession[];
  settings: ApplicationSettings;
}

export class LocalStorageRepository
  implements
    DeckRepository,
    FlashcardRepository,
    StudySessionRepository,
    SettingsRepository
{
  findAllDecks(): Deck[] {
    return readRaw(STORAGE_KEYS.decks, parseDeckArray, []);
  }

  saveDeck(deck: Deck): void {
    const decks = this.findAllDecks();
    const existing = decks.findIndex(d => d.id === deck.id);
    const next =
      existing >= 0
        ? [...decks.slice(0, existing), deck, ...decks.slice(existing + 1)]
        : [...decks, deck];
    writeRaw(STORAGE_KEYS.decks, next);
  }

  deleteDeck(id: string): void {
    const decks = this.findAllDecks().filter(d => d.id !== id);
    writeRaw(STORAGE_KEYS.decks, decks);
  }

  findAllFlashcards(): Flashcard[] {
    return readRaw(STORAGE_KEYS.flashcards, parseFlashcardArray, []);
  }

  saveFlashcard(flashcard: Flashcard): void {
    const flashcards = this.findAllFlashcards();
    const existing = flashcards.findIndex(f => f.id === flashcard.id);
    const next =
      existing >= 0
        ? [
            ...flashcards.slice(0, existing),
            flashcard,
            ...flashcards.slice(existing + 1),
          ]
        : [...flashcards, flashcard];
    writeRaw(STORAGE_KEYS.flashcards, next);
  }

  deleteFlashcard(id: string): void {
    const flashcards = this.findAllFlashcards().filter(f => f.id !== id);
    writeRaw(STORAGE_KEYS.flashcards, flashcards);
  }

  findAllStudySessions(): StudySession[] {
    return readRaw(STORAGE_KEYS.studySessions, parseStudySessionArray, []);
  }

  saveStudySession(session: StudySession): void {
    const sessions = this.findAllStudySessions();
    const existing = sessions.findIndex(s => s.id === session.id);
    const next =
      existing >= 0
        ? [...sessions.slice(0, existing), session, ...sessions.slice(existing + 1)]
        : [...sessions, session];
    writeRaw(STORAGE_KEYS.studySessions, next);
  }

  deleteStudySession(id: string): void {
    const sessions = this.findAllStudySessions().filter(s => s.id !== id);
    writeRaw(STORAGE_KEYS.studySessions, sessions);
  }

  findSettings(): ApplicationSettings {
    return readRaw(STORAGE_KEYS.settings, parseSettings, DEFAULT_SETTINGS);
  }

  saveSettings(settings: ApplicationSettings): void {
    writeRaw(STORAGE_KEYS.settings, settings);
  }

  loadAll(): PersistedState {
    return {
      decks: this.findAllDecks(),
      flashcards: this.findAllFlashcards(),
      studySessions: this.findAllStudySessions(),
      settings: this.findSettings(),
    };
  }

  saveAll(state: PersistedState): void {
    writeRaw(STORAGE_KEYS.decks, state.decks);
    writeRaw(STORAGE_KEYS.flashcards, state.flashcards);
    writeRaw(STORAGE_KEYS.studySessions, state.studySessions);
    writeRaw(STORAGE_KEYS.settings, state.settings);
  }
}
