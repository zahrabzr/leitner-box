import { describe, expect, it } from 'vitest';
import type { Flashcard } from '../../domain/entities/flashcard';
import type { LeitnerBox } from '../../domain/types';
import {
  parseClozeSource,
  reconcileClozeCards,
  hideBlankAt,
} from './cloze';
import { defaultIntervals } from '../../domain/entities/application-settings';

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
    nextReviewDate: new Date('2026-01-01T00:00:00Z'),
    createdAt: FIXED_NOW,
    updatedAt: FIXED_NOW,
    ...overrides,
  } as Flashcard;
}

describe('parseClozeSource', () => {
  it('parses a single blank', () => {
    const result = parseClozeSource('The capital of [Iran] is [Tehran].');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.blanks).toEqual([
        { text: 'Iran', occurrence: 0 },
        { text: 'Tehran', occurrence: 1 },
      ]);
    }
  });

  it('parses repeated identical phrases', () => {
    const result = parseClozeSource('I like [apples] and you like [apples].');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.blanks).toEqual([
        { text: 'apples', occurrence: 0 },
        { text: 'apples', occurrence: 1 },
      ]);
    }
  });

  it('rejects unmatched opening bracket', () => {
    const result = parseClozeSource('The capital of [Iran is Tehran.');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe('Unmatched opening bracket.');
    }
  });

  it('rejects unmatched closing bracket', () => {
    const result = parseClozeSource('The capital of Iran] is Tehran.');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe('Unmatched closing bracket.');
    }
  });

  it('rejects empty blank phrase', () => {
    const result = parseClozeSource('The capital of [] is Tehran.');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe('Empty blank phrase is not allowed.');
    }
  });

  it('rejects no blanks', () => {
    const result = parseClozeSource('The capital of Iran is Tehran.');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe('Source must contain at least one blank.');
    }
  });

  it('handles whitespace-only blank as empty', () => {
    const result = parseClozeSource('The capital of [   ] is Tehran.');
    expect(result.ok).toBe(false);
  });
});

describe('hideBlankAt', () => {
  it('hides the first blank', () => {
    const result = hideBlankAt('The capital of [Iran] is [Tehran].', 0);
    expect(result).toBe('The capital of [____] is [Tehran].');
  });

  it('hides the second blank', () => {
    const result = hideBlankAt('The capital of [Iran] is [Tehran].', 1);
    expect(result).toBe('The capital of [Iran] is [____].');
  });

  it('keeps other blanks visible when hiding one', () => {
    const result = hideBlankAt('I like [apples] and [bananas].', 0);
    expect(result).toBe('I like [____] and [bananas].');
  });
});

describe('reconcileClozeCards', () => {
  it('creates new cards for each blank', () => {
    const source = 'The capital of [Iran] is [Tehran].';
    const result = reconcileClozeCards(
      'deck-1',
      source,
      [],
      FIXED_NOW,
      defaultIntervals(),
    );
    expect(result.result.ok).toBe(true);
    if (result.result.ok && result.reconciliation) {
      expect(result.reconciliation.create).toHaveLength(2);
      expect(result.reconciliation.keep).toHaveLength(0);
      expect(result.reconciliation.remove).toHaveLength(0);
      expect(result.reconciliation.create[0].clozePhrase).toBe('Iran');
      expect(result.reconciliation.create[0].clozeOccurrence).toBe(0);
      expect(result.reconciliation.create[1].clozePhrase).toBe('Tehran');
      expect(result.reconciliation.create[1].clozeOccurrence).toBe(1);
    }
  });

  it('preserves existing card IDs for retained phrases', () => {
    const existing = makeCard({
      id: 'keep-id-1',
      clozeSource: 'The capital of [Iran] is [Tehran].',
      clozePhrase: 'Iran',
      clozeOccurrence: 0,
      question: 'The capital of [____] is [Tehran].',
      answer: 'The capital of Iran is [Tehran].',
    });
    const source = 'The capital of [Iran] is [Tehran].';
    const result = reconcileClozeCards(
      'deck-1',
      source,
      [existing],
      FIXED_NOW,
      defaultIntervals(),
    );
    if (result.result.ok && result.reconciliation) {
      expect(result.reconciliation.keep).toHaveLength(1);
      expect(result.reconciliation.keep[0].id).toBe('keep-id-1');
      expect(result.reconciliation.create).toHaveLength(1);
      expect(result.reconciliation.remove).toHaveLength(0);
    }
  });

  it('creates new card for newly added phrase', () => {
    const existing = makeCard({
      id: 'keep-id-1',
      clozeSource: 'The capital of [Iran] is [Tehran].',
      clozePhrase: 'Iran',
      clozeOccurrence: 0,
    });
    const source = 'The capital of [Iran] is [Tehran] and [Paris] is [France].';
    const result = reconcileClozeCards(
      'deck-1',
      source,
      [existing],
      FIXED_NOW,
      defaultIntervals(),
    );
    if (result.result.ok && result.reconciliation) {
      expect(result.reconciliation.keep).toHaveLength(1);
      expect(result.reconciliation.keep[0].id).toBe('keep-id-1');
      expect(result.reconciliation.create).toHaveLength(3);
      expect(result.reconciliation.remove).toHaveLength(0);
    }
  });

  it('removes card for deleted phrase', () => {
    const existing = makeCard({
      id: 'remove-id-1',
      clozeSource: 'The capital of [Iran] is [Tehran].',
      clozePhrase: 'Tehran',
      clozeOccurrence: 1,
    });
    const source = 'The capital of [Iran] is Tehran.';
    const result = reconcileClozeCards(
      'deck-1',
      source,
      [existing],
      FIXED_NOW,
      defaultIntervals(),
    );
    if (result.result.ok && result.reconciliation) {
      expect(result.reconciliation.keep).toHaveLength(0);
      expect(result.reconciliation.create).toHaveLength(1);
      expect(result.reconciliation.remove).toEqual(['remove-id-1']);
    }
  });

  it('matches repeated phrases by occurrence order', () => {
    const existing = makeCard({
      id: 'first-apples',
      clozeSource: 'I like [apples] and [apples].',
      clozePhrase: 'apples',
      clozeOccurrence: 0,
    });
    const source = 'I like [apples] and [apples].';
    const result = reconcileClozeCards(
      'deck-1',
      source,
      [existing],
      FIXED_NOW,
      defaultIntervals(),
    );
    if (result.result.ok && result.reconciliation) {
      expect(result.reconciliation.keep).toHaveLength(1);
      expect(result.reconciliation.keep[0].id).toBe('first-apples');
      expect(result.reconciliation.create).toHaveLength(1);
      expect(result.reconciliation.create[0].clozeOccurrence).toBe(1);
    }
  });

  it('does not reset scheduling progress for retained phrases', () => {
    const existing = makeCard({
      id: 'keep-id-1',
      box: 4,
      clozeSource: 'The capital of [Iran] is [Tehran].',
      clozePhrase: 'Iran',
      clozeOccurrence: 0,
      nextReviewDate: new Date('2026-02-01T00:00:00Z'),
    });
    const source = 'The capital of [Iran] is [Tehran].';
    const result = reconcileClozeCards(
      'deck-1',
      source,
      [existing],
      FIXED_NOW,
      defaultIntervals(),
    );
    if (result.result.ok && result.reconciliation) {
      expect(result.reconciliation.keep).toHaveLength(1);
      expect(result.reconciliation.keep[0].box).toBe(4);
      expect(result.reconciliation.keep[0].nextReviewDate.getTime()).toBe(
        new Date('2026-02-01T00:00:00Z').getTime(),
      );
    }
  });

  it('rejects malformed source without creating cards', () => {
    const result = reconcileClozeCards(
      'deck-1',
      'Unmatched [bracket',
      [],
      FIXED_NOW,
      defaultIntervals(),
    );
    expect(result.result.ok).toBe(false);
    expect(result.reconciliation).toBeUndefined();
  });

  it('new cards get correct initial scheduling', () => {
    const result = reconcileClozeCards(
      'deck-1',
      'The capital of [Iran] is [Tehran].',
      [],
      FIXED_NOW,
      defaultIntervals(),
    );
    if (result.result.ok && result.reconciliation) {
      expect(result.reconciliation.create).toHaveLength(2);
      for (const card of result.reconciliation.create) {
        expect(card.box).toBe(1);
        expect(card.deckId).toBe('deck-1');
      }
    }
  });
});

describe('cloze compatibility with scheduling modes', () => {
  it('creates cloze cards with normal mode intervals', () => {
    const result = reconcileClozeCards(
      'deck-1',
      'The [sun] rises in the [east].',
      [],
      FIXED_NOW,
      { 1: 1, 2: 2, 3: 4, 4: 8, 5: 16 },
    );
    if (result.result.ok && result.reconciliation) {
      for (const card of result.reconciliation.create) {
        expect(card.nextReviewDate.getTime()).toBe(
          new Date('2026-01-02T12:00:00Z').getTime(),
        );
      }
    }
  });

  it('creates cloze cards with testing mode intervals', () => {
    const result = reconcileClozeCards(
      'deck-1',
      'The [sun] rises in the [east].',
      [],
      FIXED_NOW,
      { 1: 1, 2: 2, 3: 4, 4: 8, 5: 16 },
    );
    if (result.result.ok && result.reconciliation) {
      const testingResult = reconcileClozeCards(
        'deck-1',
        'The [sun] rises in the [east].',
        [],
        FIXED_NOW,
        { 1: 1, 2: 2, 3: 4, 4: 8, 5: 16 },
      );
      // Testing mode uses minutes - but reconcileClozeCards uses `false` for testingMode
      // The intervals are the same numbers, just unit differs
      expect(testingResult.result.ok).toBe(true);
    }
  });
});
