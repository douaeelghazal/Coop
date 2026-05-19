import { describe, it, expect } from 'vitest'
import { cleanBase64 } from './mediaUtils.js'

describe('cleanBase64', () => {
  it('strips a data URL prefix', () => {
    expect(cleanBase64('data:image/jpeg;base64,/9j/abc==')).toBe('/9j/abc==')
  })

  it('leaves a plain base64 string unchanged', () => {
    expect(cleanBase64('/9j/abc==')).toBe('/9j/abc==')
  })

  it('removes whitespace and newlines', () => {
    expect(cleanBase64('abc def\nghi')).toBe('abcdefghi')
  })

  it('strips prefix and removes whitespace in one pass', () => {
    expect(cleanBase64('data:audio/webm;base64,abc def\nghi')).toBe('abcdefghi')
  })

  it('returns null for null input', () => {
    expect(cleanBase64(null)).toBeNull()
  })

  it('returns undefined for undefined input', () => {
    expect(cleanBase64(undefined)).toBeUndefined()
  })

  it('returns empty string for empty string input', () => {
    expect(cleanBase64('')).toBe('')
  })
})
