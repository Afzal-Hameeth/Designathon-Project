import { describe, expect, it } from 'vitest'
import { isEmail, nameFromEmail } from '../src/utils/validation'

describe('isEmail', () => {
  it.each(['a@b.co', 'first.last@company.example.in', '  padded@x.io  '])('accepts %s', email => {
    expect(isEmail(email)).toBe(true)
  })

  it.each(['', 'plain', '@nouser.com', 'a@b', 'a@b.', 'a@@b.com', 'a b@c.com', 'a@.com'])('rejects %s', email => {
    expect(isEmail(email)).toBe(false)
  })
})

describe('nameFromEmail', () => {
  it('turns dots and underscores into capitalised words', () => {
    expect(nameFromEmail('priya.nair@aegis.ai')).toBe('Priya Nair')
    expect(nameFromEmail('rahul_mehta@aegis.ai')).toBe('Rahul Mehta')
  })
})
