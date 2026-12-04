import { describe, expect, it } from 'vitest'
import { estimateTokens, formatTokens } from '../tokens'

describe('estimateTokens', () => {
  it('rounds up at ~4 characters per token', () => {
    expect(estimateTokens('')).toBe(0)
    expect(estimateTokens('abcd')).toBe(1)
    expect(estimateTokens('abcde')).toBe(2)
  })
})

describe('formatTokens', () => {
  it('abbreviates thousands', () => {
    expect(formatTokens(0)).toBe('0')
    expect(formatTokens(999)).toBe('999')
    expect(formatTokens(1000)).toBe('1k')
    expect(formatTokens(1234)).toBe('1.2k')
    expect(formatTokens(12500)).toBe('13k')
  })
})