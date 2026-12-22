import { describe, expect, it } from 'vitest'
import type { Flashcard } from '../entities/flashcard'
import { applyAnswer, isDue } from './scheduling'

const FIXED_NOW = new Date('2026-01-01T00:00:00Z')

function makeCard(overrides: Partial<Flashcard> = {}): Flashcard {
  return {
    id: 'card-1',
    deckId: 'deck-1',
    question: 'What is the capital of Iran?',
    answer: 'Tehran',
    box: 1,
    nextReviewDate: new Date('2026-01-01T00:00:00Z'),
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  }
}

describe('applyAnswer', () => {
  it('moves a correct Box 1 card to Box 2 in normal mode', () => {
    const card = makeCard({ box: 1 })
    const result = applyAnswer(card, true, FIXED_NOW, false)

    expect(result.box).toBe(2)
    expect(result.nextReviewDate.getTime()).toBe(
      new Date('2026-01-03T00:00:00Z').getTime(),
    )
    expect(result.updatedAt.getTime()).toBe(FIXED_NOW.getTime())
  })

  it('keeps Box 5 at Box 5 after a correct answer', () => {
    const card = makeCard({ box: 5 })
    const result = applyAnswer(card, true, FIXED_NOW, false)

    expect(result.box).toBe(5)
    expect(result.nextReviewDate.getTime()).toBe(
      new Date('2026-01-17T00:00:00Z').getTime(),
    )
  })

  it('returns an incorrect card to Box 1 from any box', () => {
    const boxes = [1, 2, 3, 4, 5]
    for (const box of boxes) {
      const card = makeCard({ box: box as 1 | 2 | 3 | 4 | 5 })
      const result = applyAnswer(card, false, FIXED_NOW, false)
      expect(result.box).toBe(1)
    }
  })

  it('uses minute-based intervals in testing mode', () => {
    const card = makeCard({ box: 1 })
    const result = applyAnswer(card, true, FIXED_NOW, true)

    expect(result.box).toBe(2)
    expect(result.nextReviewDate.getTime()).toBe(
      new Date('2026-01-01T00:02:00Z').getTime(),
    )
  })

  it('preserves unrelated flashcard properties', () => {
    const card = makeCard({
      id: 'card-42',
      deckId: 'deck-7',
      question: 'Q?',
      answer: 'A',
      createdAt: new Date('2025-12-01T00:00:00Z'),
    })
    const result = applyAnswer(card, true, FIXED_NOW, false)

    expect(result.id).toBe('card-42')
    expect(result.deckId).toBe('deck-7')
    expect(result.question).toBe('Q?')
    expect(result.answer).toBe('A')
    expect(result.createdAt.getTime()).toBe(
      new Date('2025-12-01T00:00:00Z').getTime(),
    )
    expect(result).not.toBe(card)
  })
})

describe('isDue', () => {
  it('returns true when the card is due exactly at its review timestamp', () => {
    const card = makeCard({
      nextReviewDate: new Date('2026-01-01T00:00:00Z'),
    })
    expect(isDue(card, new Date('2026-01-01T00:00:00Z'))).toBe(true)
  })

  it('returns true when now is after the review timestamp', () => {
    const card = makeCard({
      nextReviewDate: new Date('2026-01-01T00:00:00Z'),
    })
    expect(isDue(card, new Date('2026-01-01T00:00:01Z'))).toBe(true)
  })

  it('returns false when now is before the review timestamp', () => {
    const card = makeCard({
      nextReviewDate: new Date('2026-01-02T00:00:00Z'),
    })
    expect(isDue(card, new Date('2026-01-01T00:00:00Z'))).toBe(false)
  })
})
