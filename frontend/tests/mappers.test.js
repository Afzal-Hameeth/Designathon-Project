import { describe, expect, it } from 'vitest'
import { ROLES, toUser } from '../src/api/mappers/user'
import { ACTION_NEXT_STATUS, toAction } from '../src/api/mappers/action'
import { OTHER_REGULATOR, regulatorCode } from '../src/api/mappers/regulator'
import { capitalize, firstCrumb, lastCrumb, titleFromFileName } from '../src/api/mappers/text'

describe('user mapper', () => {
  it('only knows the two sign-in roles', () => {
    expect(ROLES).toEqual(['Compliance Officer', 'Administrator'])
  })

  it('maps the server user to what the interface switches on', () => {
    const user = toUser({
      id: 1, name: 'Ananya Rao', email: 'ananya.rao@arthveda.in', role: 'Compliance Officer',
      job_title: 'Chief Compliance Officer', department: 'Compliance', is_active: true, status: 'Active', last_login_at: null,
    })
    expect(user).toMatchObject({ roleKey: 'officer', title: 'Chief Compliance Officer', initials: 'AR', last: 'Never' })
  })

  it('falls back to the role when there is no job title', () => {
    expect(toUser({ id: 2, name: 'Admin User', role: 'Administrator', is_active: true }).title).toBe('Administrator')
  })
})

describe('action mapper', () => {
  const raw = {
    code: 'ACT-0001-001', title: 'Update KYC SOP', description: 'Add CKYC retrieval', action_type: 'policy_update',
    obligation_codes: ['OBL-1', 'OBL-2'], owner: { name: 'Rahul Mehta' }, owner_id: 'OWN-CISO', priority: 'high',
    due_date: null, status: 'in_progress', review_status: 'edited', acceptance_criteria: [], policy_updates: [],
    circular: { id: 1, issuer: 'Securities and Exchange Board of India', circular_no: 'SEBI/2026/1' },
  }

  it('maps the fields the pages use', () => {
    expect(toAction(raw)).toMatchObject({
      ref: 'ACT-0001-001', owner: 'Rahul Mehta', severity: 'High', regulator: 'SEBI', clause: 'OBL-1, OBL-2',
      status: 'In progress', approved: true, days: null,
    })
  })

  it('never shows an action as unassigned', () => {
    expect(toAction({ ...raw, owner: null }).owner).toBe('Owner being assigned')
  })

  it('advances one stage at a time and stops at done', () => {
    expect(ACTION_NEXT_STATUS).toEqual({ open: 'in_progress', in_progress: 'submitted', submitted: 'done' })
  })
})

describe('regulatorCode', () => {
  it.each([
    ['Reserve Bank of India', 'RBI'],
    ['Securities and Exchange Board of India', 'SEBI'],
    ['Indian Computer Emergency Response Team (CERT-In)', 'MeitY'],
    ['Insurance Regulatory and Development Authority', 'IRDAI'],
    ['Some Ministry', OTHER_REGULATOR],
    [null, OTHER_REGULATOR],
  ])('%s -> %s', (issuer, code) => {
    expect(regulatorCode(issuer)).toBe(code)
  })
})

describe('text helpers', () => {
  it('handles breadcrumbs, file names and capitalisation', () => {
    expect(lastCrumb('Policy > 3 Section > 3.1 Title')).toBe('3.1 Title')
    expect(firstCrumb('Policy > 3 Section')).toBe('Policy')
    expect(titleFromFileName('CERT-In_Directions_70B.pdf')).toBe('CERT-In Directions 70B')
    expect(capitalize('high')).toBe('High')
    expect(capitalize('')).toBe('')
  })
})
