// Backend paths, relative to API_BASE_URL. Pages and components never build these themselves.
export const endpoints = {
  circulars: () => '/api/circulars',
  circular: id => `/api/circulars/${id}`,
  circularObligations: id => `/api/circulars/${id}/obligations`,
  circularEvents: id => `/api/circulars/${id}/events`,
  circularReprocess: id => `/api/circulars/${id}/reprocess`,
  circularGaps: id => `/api/circulars/${id}/gaps`,
  circularGapSummary: id => `/api/circulars/${id}/gaps/summary`,
  circularGapAnalysis: id => `/api/circulars/${id}/gap-analysis`,
  circularExport: id => `/api/circulars/${id}/export`,
  circularSource: id => `/api/circulars/${id}/source`,
  circularClauses: id => `/api/circulars/${id}/clauses`,
  circularActionPlan: id => `/api/circulars/${id}/action-plan`,
  circularSocket: id => `/ws/circulars/${id}`,

  findings: () => '/api/findings',
  finding: id => `/api/findings/${id}`,
  findingReview: id => `/api/findings/${id}/review`,

  actions: () => '/api/actions',
  action: code => `/api/actions/${encodeURIComponent(code)}`,

  owners: () => '/api/owners',

  login: () => '/api/auth/login',
  me: () => '/api/auth/me',
  users: () => '/api/users',
  user: id => `/api/users/${id}`,

  audit: () => '/api/audit',
  graphSummary: () => '/api/graph/summary',
  graphIngest: () => '/api/graph/ingest',

  assistantAsk: () => '/api/assistant/ask',
  assistantHistory: () => '/api/assistant/history',
}
