// Small mock knowledge base standing in for the approved policy sections.
// The assistant answers only from these entries and cites them.
export const policyKb = [
  {
    keys: ['store', 'storage', 'save', 'upload', 'tool', 'saas', 'third-party', 'third party', 'customer data', 'personal data', 'share'],
    headline: 'Only with prior approval and safeguards.',
    body: 'Customer personal data may be stored in an approved third-party tool after a privacy impact assessment, vendor security review, and documented data-processing agreement.',
    cites: [
      { id: 'SEC-DP-6.2', label: 'Data Privacy › Third-party Processing', icon: 'book' },
      { id: 'CTL-TP-08', label: 'Critical Vendor Review', icon: 'shield' },
    ],
  },
  {
    keys: ['consent', 'withdraw', 'opt out', 'opt-out'],
    headline: 'Consent must be recorded and can be withdrawn.',
    body: 'Customer consent is captured with a purpose and timestamp, and a request to withdraw it must be honoured and logged. Changes to the withdrawal timeline need Compliance Officer approval before they become policy.',
    cites: [{ id: 'SEC-DP-4.2', label: 'Data Privacy › Consent Withdrawal', icon: 'book' }],
  },
  {
    keys: ['retain', 'retention', 'log', 'audit trail', 'delete', 'deletion', 'dispose', 'purge'],
    headline: 'Retention follows the approved schedule.',
    body: 'Records are kept for the period set in the retention schedule and then securely deleted. Audit logs for critical systems are archived in the SIEM and reviewed each quarter.',
    cites: [
      { id: 'SEC-DP-3.2', label: 'Data Privacy › Deletion and Disposal', icon: 'book' },
      { id: 'CTL-LOG-02', label: 'SIEM Archive', icon: 'shield' },
    ],
  },
  {
    keys: ['incident', 'breach', 'cyber', 'report', 'escalat', 'soc'],
    headline: 'Escalate incidents through the SOC immediately.',
    body: 'Suspected cyber incidents go to the Security Operations Centre, which classifies them and escalates to the CISO and Compliance. Regulatory reporting is coordinated by Compliance.',
    cites: [
      { id: 'SEC-IR-2.1', label: 'Incident Management › Incident Escalation', icon: 'book' },
      { id: 'CTL-IR-03', label: 'SOC Escalation', icon: 'shield' },
    ],
  },
  {
    keys: ['cloud', 'vendor', 'supplier', 'outsourc', 'provider', 'concentration'],
    headline: 'Vendors are risk-assessed before and during use.',
    body: 'Critical vendors, including cloud providers, go through a security and risk review before onboarding and an annual reassessment. Exit plans are maintained for critical services.',
    cites: [
      { id: 'SEC-TP-5.1', label: 'Third-party Risk › Cloud Providers', icon: 'book' },
      { id: 'CTL-TP-08', label: 'Critical Vendor Review', icon: 'shield' },
    ],
  },
  {
    keys: ['grievance', 'complaint', 'redressal', 'customer support'],
    headline: 'Grievance officer details must be published.',
    body: 'The grievance redressal officer and response timelines are published on the corporate website and reviewed every quarter.',
    cites: [
      { id: 'SEC-CX-2.3', label: 'Customer Experience › Grievance Redressal', icon: 'book' },
      { id: 'CTL-CX-01', label: 'Website Disclosure', icon: 'shield' },
    ],
  },
]

export const suggestedQuestions = [
  'Can we store customer data in this tool?',
  'How long do we retain audit logs?',
  'Who do we escalate a cyber incident to?',
]

export function answerQuestion(question) {
  const text = question.toLowerCase()
  let best = null
  let bestScore = 0
  for (const entry of policyKb) {
    const score = entry.keys.filter(key => text.includes(key)).length
    if (score > bestScore) { best = entry; bestScore = score }
  }
  if (!best) {
    return {
      headline: 'I couldn’t find an approved policy for that.',
      body: 'I can only answer from approved internal policies. Please check with the Compliance team, or rephrase your question.',
      cites: [],
    }
  }
  return best
}
