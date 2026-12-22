import { describe, expect, it } from 'vitest'
import type { LeitnerBox, ReviewInterval } from '../types'
import {
  computeNextReviewDate,
  intervalDays,
  LEITNER_INTERVAL_DAYS,
  nextBox,
  reviewInterval,
} from './leitner'

const FIXED_NOW = new Date('2026-01-01T00:00:00Z')

describe('nextBox', () => {
  it.each([
    [1, true, 2],
    [2, true, 3],
    [3, true, 4],
    [4, true, 5],
    [5, true, 5],
    [1, false, 1],
    [2, false, 1],
    [3, false, 1],
    [4, false, 1],
    [5, false, 1],
  ])('box %i with known=%s -> box %i', (currentBox, known, expected) => {
    expect(nextBox(currentBox as LeitnerBox, known)).toBe(expected)
  })
})

describe('intervalDays', () => {
  it.each([
    [1, 1],
    [2, 2],
    [3, 4],
    [4, 8],
    [5, 16],
  ])('box %i -> %i days', (box, expected) => {
    expect(intervalDays(box as LeitnerBox)).toBe(expected)
  })
})

describe('LEITNER_INTERVAL_DAYS', () => {
  it('matches PRD review intervals', () => {
    expect(LEITNER_INTERVAL_DAYS).toEqual({ 1: 1, 2: 2, 3: 4, 4: 8, 5: 16 })
  })
})

describe('reviewInterval', () => {
  it.each([
    [1, false, 1, 'days'],
    [2, false, 2, 'days'],
    [3, false, 4, 'days'],
    [4, false, 8, 'days'],
    [5, false, 16, 'days'],
    [1, true, 1, 'minutes'],
    [2, true, 2, 'minutes'],
    [3, true, 4, 'minutes'],
    [4, true, 8, 'minutes'],
    [5, true, 16, 'minutes'],
  ])(
    'box %i testing=%s -> { value: %i, unit: %s }',
    (box, testingMode, value, unit) => {
      const result: ReviewInterval = reviewInterval(
        box as LeitnerBox,
        testingMode,
      )
      expect(result.value).toBe(value)
      expect(result.unit).toBe(unit)
    },
  )
})

describe('computeNextReviewDate', () => {
  it('adds one day in normal mode for Box 1', () => {
    const result = computeNextReviewDate(1, FIXED_NOW, false)
    expect(result.getTime()).toBe(new Date('2026-01-02T00:00:00Z').getTime())
  })

  it('adds 16 days in normal mode for Box 5', () => {
    const result = computeNextReviewDate(5, FIXED_NOW, false)
    expect(result.getTime()).toBe(new Date('2026-01-17T00:00:00Z').getTime())
  })

  it('adds one minute in testing mode for Box 1', () => {
    const result = computeNextReviewDate(1, FIXED_NOW, true)
    expect(result.getTime()).toBe(new Date('2026-01-01T00:01:00Z').getTime())
  })

  it('adds 16 minutes in testing mode for Box 5', () => {
    const result = computeNextReviewDate(5, FIXED_NOW, true)
    expect(result.getTime()).toBe(new Date('2026-01-01T00:16:00Z').getTime())
  })

  it('returns a new Date instance', () => {
    const result = computeNextReviewDate(1, FIXED_NOW, false)
    expect(result).not.toBe(FIXED_NOW)
    expect(result instanceof Date).toBe(true)
  })
})
