import { daysUntil } from './dates'

// Where a finding stands:
//   pending  - waiting for an officer decision
//   open     - approved, and its action has not been verified closed yet
//   closed   - its action was verified closed
//   rejected - an officer rejected it, so no action is needed
export function findingState(finding, actions) {
  if (finding.status === 'Pending review') return 'pending'
  if (finding.status === 'Rejected') return 'rejected'
  const action = actions.find(a => a.findingId === finding.id)
  return action?.status === 'Verified closed' ? 'closed' : 'open'
}

// Open gaps still need work: not yet decided or not yet closed, and not already covered.
export function openGaps(findings, actions) {
  return findings.filter(f => f.coverage !== 'Covered' && ['pending', 'open'].includes(findingState(f, actions)))
}

// Obligations still open across every regulation. Covered obligations and rejected findings count as closed.
export function obligationCounts(circulars, findings, actions) {
  const byId = new Map(findings.map(f => [f.id, f]))
  const counts = { open: 0, awaiting: 0 }
  circulars.forEach(c => (c.items || []).forEach(item => {
    const finding = item.findingId ? byId.get(item.findingId) : null
    if (!finding) return
    const state = findingState(finding, actions)
    if (state === 'pending' || state === 'open') counts.open += 1
    if (state === 'pending') counts.awaiting += 1
  }))
  return counts
}

// Actions whose due date has passed and that are not yet verified closed.
export function overdueActions(actions) {
  return actions.filter(a => a.status !== 'Verified closed' && daysUntil(a.due) < 0)
}

export function severityCounts(findings) {
  const counts = { critical: 0, high: 0, medium: 0, low: 0 }
  findings.forEach(f => { counts[f.severity.toLowerCase()] += 1 })
  return counts
}

// Systems ranked by how many open gaps touch them, most exposed first.
export function systemExposure(findings) {
  const counts = {}
  findings.forEach(f => f.systems.forEach(s => { counts[s] = (counts[s] || 0) + 1 }))
  return Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
}
