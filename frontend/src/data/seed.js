// Static data for features without a backend API yet (users, settings, knowledge source documents),
// plus the regulator names and navigation used across the app. Regulations, findings, actions,
// owners and the audit trail all come from the backend.

// Full names of the regulators Aegis monitors.
export const regulators = {
  RBI: 'Reserve Bank of India',
  MeitY: 'Ministry of Electronics & IT',
  SEBI: 'Securities and Exchange Board of India',
  IRDAI: 'Insurance Regulatory & Development Authority',
}

export const adminDocs = [
  { name: 'Enterprise Policy Handbook v4.2', type: 'Policy handbook', size: '3.8 MB', updated: '05 Jun 2025', chunks: 148, status: 'Indexed', owner: 'Compliance' },
  { name: 'Control Register FY 2025–26', type: 'Control register', size: '924 KB', updated: '04 Jun 2025', chunks: 86, status: 'Indexed', owner: 'Risk' },
  { name: 'Systems & Data Inventory', type: 'System inventory', size: '1.2 MB', updated: '01 Jun 2025', chunks: 53, status: 'Indexed', owner: 'Technology' },
  { name: 'Third-party Risk Standard', type: 'Policy handbook', size: '680 KB', updated: '28 May 2025', chunks: 31, status: 'Needs review', owner: 'Procurement' },
]

export const seedJobs = [
  { name: 'Enterprise Policy Handbook v4.2', time: 'Today, 10:18', stage: 'Completed', sections: 148 },
  { name: 'Third-party Risk Standard', time: 'Today, 09:42', stage: 'Review required', sections: 31 },
  { name: 'Control Register FY 2025–26', time: 'Yesterday, 16:05', stage: 'Completed', sections: 86 },
]

export const seedUsers = [
  { name: 'Priya Nair', email: 'priya@aegis.ai', role: 'Compliance Officer', status: 'Active', initials: 'PN', last: 'Today' },
  { name: 'Arjun Mehta', email: 'arjun@aegis.ai', role: 'Control Owner', status: 'Active', initials: 'AM', last: 'Today' },
  { name: 'Rhea Sen', email: 'rhea@aegis.ai', role: 'Auditor', status: 'Active', initials: 'RS', last: 'Yesterday' },
]

export const defaultSettings = { verifyQuotes: true, routeAll: true, minConfidence: '70', mfa: true, snapshots: true, timeout: '30' }

export const officerNav = [
  ['dashboard', 'grid', 'Overview'], ['circulars', 'file', 'Regulations'], ['review', 'review', 'Review queue'],
  ['actions', 'check', 'Actions'], ['audit', 'history', 'Audit trail'],
]

export const adminNav = [
  ['sources', 'database', 'Knowledge sources'], ['regulations', 'file', 'Regulations'], ['ingestion', 'upload', 'Ingestion activity'],
  ['users', 'users', 'Users & roles'], ['settings', 'settings', 'System settings'],
]
