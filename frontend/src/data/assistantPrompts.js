// Starter questions shown in an empty Ask Aegis conversation.
export const suggestedQuestions = [
  'Can we store customer KYC documents in Google Drive?',
  'How long do we retain security logs?',
  'How quickly must we report a cyber incident, and to whom?',
]

// How each assistant verdict is labelled in the chat.
export const VERDICTS = {
  allowed: { label: 'Allowed', tone: 'success' },
  not_allowed: { label: 'Not allowed', tone: 'critical' },
  conditional: { label: 'Allowed with conditions', tone: 'warning' },
  unclear: { label: 'Not covered by approved policy', tone: 'neutral' },
}

export const CITATION_ICONS = { PolicySection: 'book', Policy: 'book', Control: 'shield', System: 'database', Owner: 'user' }
