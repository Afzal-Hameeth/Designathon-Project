import { describe, expect, it } from 'vitest'
import { clausePage } from '../src/hooks/useViewSource'

const clauses = [
  { ref: '5', page_start: 2 },
  { ref: '5.2', page_start: 2 },
  { ref: '5.5', page_start: 3 },
  { ref: '5.5.1', page_start: 4 },
  { ref: '15', page_start: 9 },
]

describe('clausePage', () => {
  it('finds the exact clause', () => {
    expect(clausePage(clauses, '5.2')).toBe(2)
  })

  it('falls back to the nearest parent clause', () => {
    expect(clausePage(clauses, '5.5.1(a)')).toBe(4)
    expect(clausePage(clauses, '5.5.3')).toBe(3)
  })

  it('does not confuse 15 with 5', () => {
    expect(clausePage(clauses, '15')).toBe(9)
  })

  it('returns undefined when nothing matches', () => {
    expect(clausePage(clauses, '7.1')).toBeUndefined()
  })
})
