// Cache keys for TanStack Query. Mutations invalidate by these prefixes.
export const queryKeys = {
  circulars: ['circulars'],
  circular: id => ['circulars', id],
  circularGaps: id => ['circulars', id, 'gaps'],
  circularGapSummary: id => ['circulars', id, 'gap-summary'],
  circularObligations: id => ['circulars', id, 'obligations'],
  circularActionPlan: id => ['circulars', id, 'action-plan'],
  findings: ['findings'],
  actions: ['actions'],
  owners: ['owners'],
  users: ['users'],
  audit: ['audit'],
  graphSummary: ['graph-summary'],
  assistantHistory: ['assistant-history'],
}
