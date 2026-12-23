import type { Flashcard } from '../entities/flashcard';
import type { LeitnerBox } from '../types';
import { computeNextReviewDate } from '../rules/leitner';

const BLANK = '[____]';

export interface ClozeBlank {
  text: string;
  occurrence: number;
}

interface ParseClozeError {
  ok: false;
  error: string;
}

interface ParseClozeSuccess {
  ok: true;
  blanks: ClozeBlank[];
}

export type ParseClozeResult = ParseClozeError | ParseClozeSuccess;

export function parseClozeSource(source: string): ParseClozeResult {
  const blanks: ClozeBlank[] = [];
  let openIndex = -1;
  let occurrence = 0;

  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (ch === '[') {
      if (openIndex !== -1) {
        return { ok: false, error: 'Unmatched opening bracket.' };
      }
      openIndex = i;
    } else if (ch === ']') {
      if (openIndex === -1) {
        return { ok: false, error: 'Unmatched closing bracket.' };
      }
      const text = source.slice(openIndex + 1, i);
      if (text.trim().length === 0) {
        return { ok: false, error: 'Empty blank phrase is not allowed.' };
      }
      blanks.push({ text, occurrence });
      openIndex = -1;
      occurrence += 1;
    }
  }

  if (openIndex !== -1) {
    return { ok: false, error: 'Unmatched opening bracket.' };
  }
  if (blanks.length === 0) {
    return { ok: false, error: 'Source must contain at least one blank.' };
  }
  return { ok: true, blanks };
}

export function hideBlankAt(source: string, blankIndex: number): string {
  let found = 0;
  let result = '';
  let i = 0;

  while (i < source.length) {
    const openIndex = source.indexOf('[', i);
    if (openIndex === -1) {
      result += source.slice(i);
      break;
    }
    const closeIndex = source.indexOf(']', openIndex);
    if (closeIndex === -1) {
      result += source.slice(i);
      break;
    }
    result += source.slice(i, openIndex);
    if (found === blankIndex) {
      result += BLANK;
    } else {
      result += source.slice(openIndex, closeIndex + 1);
    }
    found += 1;
    i = closeIndex + 1;
  }

  return result;
}

export interface ClozeReconciliation {
  create: Flashcard[];
  keep: Flashcard[];
  remove: string[];
}

export function reconcileClozeCards(
  deckId: string,
  source: string,
  existingCards: Flashcard[],
  now: Date,
  intervals: Record<LeitnerBox, number>,
): { result: ParseClozeResult; reconciliation?: ClozeReconciliation } {
  const parsed = parseClozeSource(source);
  if (!parsed.ok) {
    return { result: parsed };
  }

  const blanks = parsed.blanks;
  const existingByKey = new Map<string, Flashcard>();
  for (const card of existingCards) {
    if (
      typeof card.clozePhrase === 'string' &&
      typeof card.clozeOccurrence === 'number'
    ) {
      existingByKey.set(`${card.clozePhrase}|${card.clozeOccurrence}`, card);
    }
  }

  const keep: Flashcard[] = [];
  const create: Flashcard[] = [];
  const usedKeys = new Set<string>();

  for (const blank of blanks) {
    const key = `${blank.text}|${blank.occurrence}`;
    const existing = existingByKey.get(key);
    if (existing) {
      usedKeys.add(key);
      keep.push({
        ...existing,
        clozeSource: source,
        question: hideBlankAt(source, blank.occurrence),
        answer: source,
        updatedAt: now,
      });
    } else {
      create.push(makeClozeCard(deckId, source, blank, now, intervals));
    }
  }

  const remove = existingCards
    .filter(
      (card): card is Flashcard & { clozePhrase: string; clozeOccurrence: number } =>
        typeof card.clozePhrase === 'string' &&
        typeof card.clozeOccurrence === 'number',
    )
    .filter(card => !usedKeys.has(`${card.clozePhrase}|${card.clozeOccurrence}`))
    .map(card => card.id);

  return {
    result: parsed,
    reconciliation: { create, keep, remove },
  };
}

function makeClozeCard(
  deckId: string,
  source: string,
  blank: ClozeBlank,
  now: Date,
  intervals: Record<LeitnerBox, number>,
): Flashcard {
  return {
    id: crypto.randomUUID(),
    deckId,
    question: hideBlankAt(source, blank.occurrence),
    answer: source,
    box: 1,
    nextReviewDate: computeNextReviewDate(1, now, false, intervals),
    createdAt: now,
    updatedAt: now,
    clozeSource: source,
    clozePhrase: blank.text,
    clozeOccurrence: blank.occurrence,
  };
}

